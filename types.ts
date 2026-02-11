
export enum AppStatus {
  STOPPED = 'STOPPED',
  LISTENING = 'LISTENING',
  PAUSED = 'PAUSED',
}

export enum VisibilityMode {
  VISIBLE = 'VISIBLE',
  MINIMAL = 'MINIMAL',
  HIDDEN = 'HIDDEN',
}

export enum STTProvider {
  GOOGLE = 'GOOGLE',
  SPEECHMATICS = 'SPEECHMATICS',
}

export interface TranscriptUtterance {
  id: string;
  timestamp: number;
  speaker: string;
  text: string;
  isFinal: boolean;
}

export interface SessionRecord {
  id: string;
  startTime: number;
  duration: number;
  transcriptCount: number;
  provider: STTProvider;
  language: string;
}

export interface AppSettings {
  onboarded: boolean;
  provider: STTProvider;
  googleCredentialsPath?: string;
  speechmaticsKey?: string;
  language: string;
  captureSystemAudio: boolean;
  captureMicrophone: boolean;
  visibilityMode: VisibilityMode;
  alwaysOnTop: boolean;
  fontSize: 'normal' | 'large' | 'extra-large';
  stressMode: boolean;
}

export interface IpcApi {
  startSession: () => void;
  stopSession: () => void;
  pauseSession: () => void;
  saveSettings: (settings: AppSettings) => void;
  getSettings: () => Promise<AppSettings>;
  exportTranscript: (format: 'txt' | 'docx' | 'srt', sessionData: TranscriptUtterance[]) => Promise<boolean>;
  getSessionHistory: () => Promise<SessionRecord[]>;
  saveSessionRecord: (record: SessionRecord) => Promise<void>;
  onTranscriptUpdate: (callback: (utterance: TranscriptUtterance) => void) => void;
  onStatusChange: (callback: (status: AppStatus) => void) => void;
  onDebugMessage: (callback: (msg: string) => void) => void;
  onSystemAudioRequest: () => Promise<string>;
  sendAudioChunk: (chunk: Uint8Array) => void;
  openExternalLink: (url: string) => void;
  selectGoogleJson: () => Promise<string | null>;
  testProvider: (provider: STTProvider, keyOrPath: string) => Promise<{ success: boolean; message: string }>;
}

declare global {
  interface Window {
    interpShield: IpcApi;
  }
}
