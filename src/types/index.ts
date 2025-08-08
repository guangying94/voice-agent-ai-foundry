export interface LogMessage {
  id: string;
  message: string;
  timestamp: Date;
  type: 'info' | 'error' | 'success';
}

export interface RealtimeEvent {
  type: string;
  name?: string;
  arguments?: string;
  call_id?: string;
  error?: { message: string };
  // Transcript-related properties
  event_id?: string;
  response_id?: string;
  item_id?: string;
  output_index?: number;
  content_index?: number;
  delta?: string;
  [key: string]: any;
}
