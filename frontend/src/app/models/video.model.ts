export interface Video {
  id: string;
  filename: string;
  original_name: string;
  file_path: string;
  created_at?: string;
}

export interface Note {
  id: string;
  video_id: string;
  timestamp: number;
  content: string;
  created_at?: string;
}
