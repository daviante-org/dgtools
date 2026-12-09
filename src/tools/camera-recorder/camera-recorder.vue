<script setup lang="ts">
import _ from 'lodash';

import { useMediaRecorder } from './useMediaRecorder';

interface Media {
  type: 'image' | 'video'
  value: string
  createdAt: Date
  extension?: string
}

const permissionConstraints: MediaStreamConstraints = { video: true, audio: true };

const {
  devices,
  videoInputs: cameras,
  audioInputs: microphones,
  permissionGranted,
  isSupported,
  ensurePermissions,
} = useDevicesList({
  requestPermissions: false,
  constraints: permissionConstraints,
  onUpdated() {
    refreshCurrentDevices();
  },
});

const video = ref<HTMLVideoElement>();
const medias = ref<Media[]>([]);
const currentCamera = ref<string | undefined>(cameras.value[0]?.deviceId);
const currentMicrophone = ref<string | undefined>(microphones.value[0]?.deviceId);
const permissionCannotBePrompted = ref(false);
const audioUnavailable = ref(false);

const {
  stream,
  start,
  stop,
  enabled: isMediaStreamAvailable,
} = useUserMedia({
  constraints: computed(() => ({
    video: currentCamera.value ? { deviceId: currentCamera.value } : true,
    ...(!audioUnavailable.value && currentMicrophone.value
      ? { audio: { deviceId: currentMicrophone.value } }
      : { audio: false }),
  })),
  autoSwitch: true,
});

const {
  isRecordingSupported,
  onRecordAvailable,
  startRecording,
  stopRecording,
  pauseRecording,
  recordingState,
  resumeRecording,
} = useMediaRecorder({
  stream,
});

onRecordAvailable((value, mimeType) => {
  const extension = mimeType.includes('mp4') ? 'mp4' : 'webm';
  medias.value.unshift({ type: 'video', value, createdAt: new Date(), extension });
});

function refreshCurrentDevices() {
  if (_.isNil(currentCamera.value) || !cameras.value.find(i => i.deviceId === currentCamera.value)) {
    currentCamera.value = cameras.value[0]?.deviceId;
  }

  if (_.isNil(currentMicrophone.value) || !microphones.value.find(i => i.deviceId === currentMicrophone.value)) {
    currentMicrophone.value = microphones.value[0]?.deviceId;
  }
}

function isNotFoundError(err: unknown): boolean {
  const name = err instanceof DOMException ? err.name : (err as { name?: string })?.name;
  return name === 'NotFoundError' || name === 'DevicesNotFoundError';
}

async function syncEnumeratedDevices() {
  if (navigator.mediaDevices?.enumerateDevices) {
    devices.value = await navigator.mediaDevices.enumerateDevices();
    refreshCurrentDevices();
  }
}

async function requestPermissions() {
  permissionCannotBePrompted.value = false;
  try {
    await ensurePermissions();
    await syncEnumeratedDevices();
  }
  catch (e) {
    if (isNotFoundError(e)) {
      try {
        audioUnavailable.value = true;
        permissionConstraints.audio = false;
        const videoOnlyStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        videoOnlyStream.getTracks().forEach(track => track.stop());
        permissionGranted.value = true;
        await syncEnumeratedDevices();
      }
      catch {
        permissionCannotBePrompted.value = true;
      }
    }
    else {
      permissionCannotBePrompted.value = true;
    }
  }
}

async function startWebcam() {
  if (!permissionGranted.value) {
    await requestPermissions();
    if (!permissionGranted.value) {
      return;
    }
  }

  try {
    await start();
  }
  catch (e) {
    if (isNotFoundError(e) && !audioUnavailable.value) {
      audioUnavailable.value = true;
      currentMicrophone.value = undefined;
      try {
        await start();
      }
      catch {
        permissionCannotBePrompted.value = true;
      }
    }
  }
}

function takeScreenshot() {
  if (!video.value) {
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.width = video.value.videoWidth;
  canvas.height = video.value.videoHeight;
  canvas.getContext('2d')?.drawImage(video.value, 0, 0);
  const image = canvas.toDataURL('image/png');

  medias.value.unshift({ type: 'image', value: image, createdAt: new Date(), extension: 'png' });
}

watchEffect(() => {
  if (video.value && stream.value) {
    video.value.muted = true;
    video.value.srcObject = stream.value;
  }
});

function revokeMediaUrl(media: Media) {
  if (media.value.startsWith('blob:')) {
    URL.revokeObjectURL(media.value);
  }
}

function deleteMedia(index: number) {
  const [removed] = medias.value.splice(index, 1);
  if (removed) {
    revokeMediaUrl(removed);
  }
}

onBeforeUnmount(() => {
  medias.value.forEach(revokeMediaUrl);
  stop();
});

function downloadMedia({ type, value, createdAt, extension }: Media) {
  const link = document.createElement('a');
  link.href = value;
  const ext = extension ?? (type === 'image' ? 'png' : 'webm');
  link.download = `${type}-${createdAt.getTime()}.${ext}`;
  link.click();
}
</script>

<template>
  <div>
    <c-card v-if="!isSupported">
      Your browser does not support recording video from camera
    </c-card>

    <c-card v-else-if="!permissionGranted" text-center>
      You need to grant permission to use your camera and microphone

      <c-alert v-if="permissionCannotBePrompted" mt-4 text-left>
        Your browser has blocked permission request or does not support it. You need to grant permission manually in
        your browser settings (usually the lock icon in the address bar).
      </c-alert>

      <div v-else mt-4 flex justify-center>
        <c-button type="primary" @click="requestPermissions">
          <icon-mdi-shield-check-outline text-16px />
          Grant permission
        </c-button>
      </div>
    </c-card>

    <c-card v-else>
      <div flex flex-col gap-2>
        <c-select
          v-model:value="currentCamera"
          label-position="left"
          label-width="60px"
          label="Video:"
          :options="cameras.map(({ deviceId, label }) => ({ value: deviceId, label }))"
          placeholder="Select camera"
        />
        <c-select
          v-if="!audioUnavailable && currentMicrophone && microphones.length > 0"
          v-model:value="currentMicrophone"
          label="Audio:"
          label-position="left"
          label-width="60px"
          :options="microphones.map(({ deviceId, label }) => ({ value: deviceId, label }))"
          placeholder="Select microphone"
        />
      </div>

      <div v-if="!isMediaStreamAvailable" mt-3 flex justify-center>
        <c-button type="primary" @click="startWebcam">
          <icon-mdi-video-outline text-16px />
          Start webcam
        </c-button>
      </div>

      <div v-else>
        <div my-2>
          <video ref="video" autoplay controls muted playsinline max-h-full w-full />
        </div>

        <div flex items-center justify-between gap-2>
          <c-button :disabled="!isMediaStreamAvailable" @click="takeScreenshot">
            <icon-mdi-camera text-16px />
            Take screenshot
          </c-button>

          <div v-if="isRecordingSupported" flex justify-center gap-2>
            <c-button v-if="recordingState === 'stopped'" @click="startRecording">
              <icon-mdi-video text-16px />
              Start recording
            </c-button>

            <c-button v-if="recordingState === 'recording'" @click="pauseRecording">
              <icon-mdi-pause text-16px />
              Pause
            </c-button>

            <c-button v-if="recordingState === 'paused'" @click="resumeRecording">
              <icon-mdi-play text-16px />
              Resume
            </c-button>

            <c-button v-if="recordingState !== 'stopped'" type="error" @click="stopRecording">
              <icon-mdi-record text-16px />
              Stop
            </c-button>
          </div>
          <div v-else italic op-60>
            Video recording is not supported in your browser
          </div>
        </div>
      </div>
    </c-card>

    <div grid grid-cols-2 mt-5 gap-2>
      <c-card v-for="({ type, value, createdAt, extension }, index) in medias" :key="`${createdAt.getTime()}-${index}`">
        <img v-if="type === 'image'" :src="value" max-h-full w-full alt="screenshot">

        <video v-else :src="value" controls max-h-full w-full />

        <div flex items-center justify-between>
          <div font-bold>
            {{ type === 'image' ? 'Screenshot' : 'Video' }}
          </div>

          <div flex gap-2>
            <c-button @click="downloadMedia({ type, value, createdAt, extension })">
              <icon-mdi-download />
            </c-button>

            <c-button @click="deleteMedia(index)">
              <icon-mdi-delete-outline />
            </c-button>
          </div>
        </div>
      </c-card>
    </div>
  </div>
</template>
