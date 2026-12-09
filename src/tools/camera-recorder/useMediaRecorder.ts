import { type Ref, computed, ref } from 'vue';

export { useMediaRecorder };

const SUPPORTED_VIDEO_MIME_TYPES = ['video/webm;codecs=vp9', 'video/webm', 'video/mp4'] as const;

function getSupportedMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined;
  }

  return SUPPORTED_VIDEO_MIME_TYPES.find(mimeType => MediaRecorder.isTypeSupported(mimeType));
}

function useMediaRecorder({ stream }: { stream: Ref<MediaStream | undefined> }): {
  isRecordingSupported: Ref<boolean>
  recordingState: Ref<'stopped' | 'recording' | 'paused'>
  startRecording: () => void
  stopRecording: () => void
  pauseRecording: () => void
  resumeRecording: () => void
  onRecordAvailable: (cb: (url: string, mimeType: string) => void) => void
} {
  const supportedMimeType = computed(() => getSupportedMimeType());
  const isRecordingSupported = computed(() => Boolean(supportedMimeType.value));
  const mediaRecorder = ref<MediaRecorder | null>(null);
  const recordedChunks = ref<Blob[]>([]);
  const recordAvailable = createEventHook<[string, string]>();
  const recordingState = ref<'stopped' | 'recording' | 'paused'>('stopped');

  const createVideo = (mimeType: string) => {
    const blob = new Blob(recordedChunks.value, { type: mimeType });
    const url = URL.createObjectURL(blob);
    recordedChunks.value = [];
    return url;
  };

  const startRecording = () => {
    const mimeType = supportedMimeType.value;
    if (!mimeType) {
      return;
    }
    if (!stream.value) {
      return;
    }
    if (recordingState.value !== 'stopped') {
      return;
    }

    mediaRecorder.value = new MediaRecorder(stream.value, { mimeType });

    mediaRecorder.value.ondataavailable = (e) => {
      if (e.data.size > 0) {
        recordedChunks.value.push(e.data);
      }
    };

    mediaRecorder.value.onstop = () => {
      recordingState.value = 'stopped';
      recordAvailable.trigger([createVideo(mimeType), mimeType]);
    };

    if (mediaRecorder.value.state !== 'inactive') {
      return;
    }

    mediaRecorder.value.start();
    recordingState.value = 'recording';
  };

  const stopRecording = () => {
    if (!isRecordingSupported.value) {
      return;
    }
    if (!mediaRecorder.value) {
      return;
    }
    if (recordingState.value === 'stopped') {
      return;
    }

    mediaRecorder.value.stop();
    recordingState.value = 'stopped';
  };

  const pauseRecording = () => {
    if (!isRecordingSupported.value) {
      return;
    }
    if (!mediaRecorder.value) {
      return;
    }
    if (recordingState.value !== 'recording') {
      return;
    }

    mediaRecorder.value.pause();
    recordingState.value = 'paused';
  };

  const resumeRecording = () => {
    if (!isRecordingSupported.value) {
      return;
    }
    if (!mediaRecorder.value) {
      return;
    }

    if (recordingState.value !== 'paused') {
      return;
    }

    mediaRecorder.value.resume();
    recordingState.value = 'recording';
  };

  return {
    isRecordingSupported,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    recordingState,

    onRecordAvailable: (cb: (url: string, mimeType: string) => void) => {
      recordAvailable.on(([url, mimeType]) => cb(url, mimeType));
    },
  };
}
