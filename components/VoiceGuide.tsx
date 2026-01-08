
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';
import { Mic, Loader2, Sparkles } from 'lucide-react';
import { Node } from '../types';

// Helpers
const decode = (base64: string) => {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
};

const encode = (bytes: Uint8Array) => {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
};

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export type VoiceGuideHandle = {
  narrate: (text: string) => Promise<void>;
  isActive: () => boolean;
  connectToggle: () => void;
};

const VoiceGuide = forwardRef<VoiceGuideHandle, { selectedNode: Node | null }>(
  ({ selectedNode }, ref) => {
    const [isActive, setIsActive] = useState(false);
    const [status, setStatus] = useState<'idle' | 'connecting' | 'active' | 'speaking'>('idle');

    const sessionPromiseRef = useRef<Promise<any> | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const nextStartTimeRef = useRef<number>(0);
    const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
    const narrationResolversRef = useRef<Array<() => void>>([]);
    const isTurnActiveRef = useRef(false);
    const isModelDoneRef = useRef(false);
    const lastNarratedNodeId = useRef<string | null>(null);

    const micStreamRef = useRef<MediaStream | null>(null);
    const processorRef = useRef<any>(null);
    const inputCtxRef = useRef<AudioContext | null>(null);

    const stopAudio = useCallback(() => {
      sourcesRef.current.forEach((source) => {
        try { source.stop(); } catch {}
      });
      sourcesRef.current.clear();
      nextStartTimeRef.current = 0;
      isTurnActiveRef.current = false;
      isModelDoneRef.current = false;
      
      // Clear all resolvers
      while (narrationResolversRef.current.length) {
        const r = narrationResolversRef.current.shift();
        if (r) r();
      }
    }, []);

    const cleanupSession = useCallback(() => {
      setIsActive(false);
      setStatus('idle');
      sessionPromiseRef.current = null; // Clear the ref immediately
      stopAudio();
      
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach(t => t.stop());
        micStreamRef.current = null;
      }
      if (processorRef.current) {
        try { processorRef.current.disconnect(); } catch {}
        processorRef.current = null;
      }
      if (inputCtxRef.current) {
        try { inputCtxRef.current.close(); } catch {}
        inputCtxRef.current = null;
      }
    }, [stopAudio]);

    const tryResolveTurn = useCallback(() => {
      if (isModelDoneRef.current && sourcesRef.current.size === 0) {
        setStatus('active');
        isTurnActiveRef.current = false;
        const resolver = narrationResolversRef.current.shift();
        if (resolver) resolver();
      }
    }, []);

    // Expose imperative API
    useImperativeHandle(ref, () => ({
      isActive: () => isActive,
      connectToggle: () => connect(),
      narrate: (text: string) => {
        return new Promise<void>((resolve) => {
          const currentPromise = sessionPromiseRef.current;
          if (currentPromise && isActive) {
            currentPromise.then((session: any) => {
              narrationResolversRef.current.push(resolve);
              isTurnActiveRef.current = true;
              isModelDoneRef.current = false;
              
              const payload = { parts: [{ text }] };
              if (typeof session.send === 'function') {
                session.send(payload);
              } else if (typeof session.sendClientContent === 'function') {
                session.sendClientContent({ turns: [payload], turnComplete: true });
              }
            }).catch(() => {
              resolve(); // Don't block tour on error
            });
          } else {
            // Fallback for non-active curator: simulate narration time
            setTimeout(resolve, 4000);
          }
        });
      }
    }), [isActive]);

    const connect = async () => {
      if (isActive || status === 'connecting') {
        if (sessionPromiseRef.current) {
          sessionPromiseRef.current.then(s => s.close()).catch(() => {});
        }
        cleanupSession();
        return;
      }

      setStatus('connecting');
      
      // Ensure AudioContext is ready (must be within user gesture)
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
          systemInstruction: 'You are Ray Swan\'s AI Curator. Provide short, evocative narrations. Under 2 sentences.',
        },
        callbacks: {
          onopen: () => {
            setIsActive(true);
            setStatus('active');
            sessionPromise.then((s: any) => {
              const msg = { parts: [{ text: "Digital universe synchronization complete. Ready for traversal." }] };
              if (typeof s.send === 'function') s.send(msg);
              else if (typeof s.sendClientContent === 'function') s.sendClientContent({ turns: [msg], turnComplete: true });
            });
          },
          onmessage: async (message: LiveServerMessage) => {
            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio && audioContextRef.current) {
              setStatus('speaking');
              const ctx = audioContextRef.current;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
              const source = ctx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(ctx.destination);
              
              source.onended = () => {
                sourcesRef.current.delete(source);
                tryResolveTurn();
              };

              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              sourcesRef.current.add(source);
            }

            if (message.serverContent?.turnComplete) {
              isModelDoneRef.current = true;
              tryResolveTurn();
            }

            if (message.serverContent?.interrupted) {
              stopAudio();
            }
          },
          onerror: (e) => {
            console.error("Live API Error:", e);
            cleanupSession();
          },
          onclose: () => {
            cleanupSession();
          }
        }
      });

      // Catch immediate connection errors like 'Deadline expired'
      sessionPromise.catch((err) => {
        console.error("Session failed to start:", err);
        cleanupSession();
      });

      sessionPromiseRef.current = sessionPromise;

      // Mic setup (Background task)
      navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
        micStreamRef.current = stream;
        inputCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        const source = inputCtxRef.current.createMediaStreamSource(stream);
        const processor = inputCtxRef.current.createScriptProcessor(4096, 1, 1);
        processor.onaudioprocess = (e: AudioProcessingEvent) => {
          const inputData = e.inputBuffer.getChannelData(0);
          const l = inputData.length;
          const int16 = new Int16Array(l);
          for (let i = 0; i < l; i++) int16[i] = Math.max(-32768, Math.min(32767, Math.floor(inputData[i] * 32768)));
          const base64 = encode(new Uint8Array(int16.buffer));
          sessionPromiseRef.current?.then((session: any) => {
            if (typeof session.sendRealtimeInput === 'function') {
              session.sendRealtimeInput({
                media: { data: base64, mimeType: 'audio/pcm;rate=16000' }
              });
            }
          }).catch(() => {});
        };
        source.connect(processor);
        processor.connect(inputCtxRef.current.destination);
        processorRef.current = processor;
      }).catch(err => {
        console.warn("Microphone access failed:", err);
      });
    };

    // Auto-narrate on manual selection
    useEffect(() => {
      if (isActive && selectedNode && selectedNode.id !== lastNarratedNodeId.current && !isTurnActiveRef.current) {
        lastNarratedNodeId.current = selectedNode.id;
        stopAudio();
        const prompt = `Arrival at ${selectedNode.label}. Briefly narrate its context.`;
        sessionPromiseRef.current?.then((s: any) => {
          narrationResolversRef.current.push(() => {});
          const payload = { parts: [{ text: prompt }] };
          if (typeof s.send === 'function') s.send(payload);
          else if (typeof s.sendClientContent === 'function') s.sendClientContent({ turns: [payload], turnComplete: true });
        }).catch(() => {});
      }
    }, [selectedNode, isActive, stopAudio]);

    return (
      <div className="absolute bottom-8 right-8 z-50 flex flex-col items-end gap-3 pointer-events-auto">
        {isActive && (
          <div className="flex flex-col items-end gap-2 animate-in fade-in slide-in-from-bottom-4">
             <div className="px-4 py-2 rounded-2xl bg-black/60 border border-cyan-500/30 backdrop-blur-xl flex items-center gap-3 shadow-[0_0_20px_rgba(6,182,212,0.2)]">
               <div className="flex gap-1 items-center h-4">
                 {[1,2,3,4].map(i => (
                   <div key={i} className={`w-1 bg-cyan-400 rounded-full transition-all duration-200 ${status === 'speaking' ? 'animate-bounce' : 'h-1'}`} style={{ animationDelay: `${i * 0.1}s`, height: status === 'speaking' ? '100%' : '4px' }} />
                 ))}
               </div>
               <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-400">
                 {status === 'speaking' ? 'Curator Narrating' : 'Curator Listening'}
               </span>
             </div>
          </div>
        )}

        <button 
          onClick={connect} 
          disabled={status === 'connecting'}
          className={`group relative flex items-center justify-center w-16 h-16 rounded-full transition-all duration-500 shadow-2xl border ${isActive ? 'bg-cyan-500 border-cyan-400 text-black scale-110' : 'bg-black/80 border-white/10 text-white hover:border-cyan-500/50 hover:bg-black'} ${status === 'connecting' ? 'cursor-wait' : 'cursor-pointer'}`}
        >
          {status === 'connecting' ? <Loader2 className="animate-spin" size={24} /> : isActive ? <Sparkles className="animate-pulse" size={24} /> : <Mic size={24} />}
          {isActive && <div className="absolute inset-0 rounded-full animate-ping bg-cyan-500/20" />}
          <div className={`absolute right-full mr-4 px-3 py-1.5 rounded-lg bg-black/80 border border-white/10 text-[10px] font-bold uppercase tracking-widest whitespace-nowrap transition-all duration-300 opacity-0 group-hover:opacity-100 transform translate-x-2 group-hover:translate-x-0 ${isActive ? 'text-cyan-400' : 'text-white/60'}`}>
            {status === 'connecting' ? 'Synchronizing...' : isActive ? 'Dismiss AI Guide' : 'Summon AI Guide'}
          </div>
        </button>
      </div>
    );
  }
);

export default VoiceGuide;
