
import React, { forwardRef, useImperativeHandle, useRef, useEffect } from 'react';
import { CameraControls as DreiCameraControls } from '@react-three/drei';
import * as THREE from 'three';

export type CameraControllerHandle = {
  flyTo: (camPos: THREE.Vector3, targetPos: THREE.Vector3, opts?: { duration?: number }) => void;
  setOverview: () => void;
};

interface CameraControllerProps {
  selectedNodeId: string | null;
  nodes: any[];
  reducedMotion?: boolean;
}

const CameraController = forwardRef<CameraControllerHandle, CameraControllerProps>(
  ({ selectedNodeId, nodes, reducedMotion }, ref) => {
    const controlsRef = useRef<any>(null);

    useImperativeHandle(ref, () => ({
      flyTo(camPos: THREE.Vector3, targetPos: THREE.Vector3, opts = { duration: 800 }) {
        if (!controlsRef.current) return;
        const duration = reducedMotion ? 0 : opts.duration;
        controlsRef.current.setLookAt(
          camPos.x, camPos.y, camPos.z,
          targetPos.x, targetPos.y, targetPos.z,
          duration > 0
        );
      },
      setOverview() {
        if (!controlsRef.current) return;
        controlsRef.current.setLookAt(0, 30, 60, 0, 0, 0, !reducedMotion);
      }
    }), [reducedMotion]);

    useEffect(() => {
        if (controlsRef.current) {
            controlsRef.current.smoothTime = reducedMotion ? 0.01 : 0.8;
        }
    }, [reducedMotion]);

    return (
      <DreiCameraControls ref={controlsRef} makeDefault minDistance={2} maxDistance={200} dollySpeed={reducedMotion ? 0 : 0.5} smoothTime={reducedMotion ? 0.01 : 0.8} />
    );
  }
);

export default CameraController;
