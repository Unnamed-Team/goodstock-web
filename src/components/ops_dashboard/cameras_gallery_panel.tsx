import type { ReactElement } from "react";
import type { CameraAnchor } from "../../services/api_client";
import { cleanCameraLabel } from "../../services/spatial_projection";

type CamerasGalleryPanelProps = {
  cameras: CameraAnchor[];
  activeCamera: CameraAnchor | null;
  onSelectCamera: (cameraId: string) => void;
};

export function CamerasGalleryPanel({
  cameras,
  activeCamera,
  onSelectCamera,
}: CamerasGalleryPanelProps): ReactElement {
  return (
    <div className="flex flex-col gap-2.5">
      {activeCamera !== null ? (
        <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)]">
          <img
            src={activeCamera.reference_frame_url}
            alt={`Cámara ${cleanCameraLabel(activeCamera.label)}`}
            className="block h-[270px] w-full object-cover sm:h-[305px]"
          />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-1.5">
        {cameras.map((cam) => {
          const isCamActive = activeCamera?.camera_id === cam.camera_id;
          return (
            <button
              key={cam.camera_id}
              type="button"
              aria-pressed={isCamActive}
              onClick={() => onSelectCamera(cam.camera_id)}
              className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                isCamActive
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]"
                  : "border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {cleanCameraLabel(cam.label)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
