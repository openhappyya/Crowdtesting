import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Video, Note } from '../models/video.model';

@Injectable({
  providedIn: 'root'
})
export class VideoService {
  private apiUrl = 'http://localhost:3000/api';

  constructor(private http: HttpClient) {}

  getVideos(): Observable<Video[]> {
    return this.http.get<Video[]>(`${this.apiUrl}/videos`);
  }

  getVideo(id: string): Observable<Video> {
    return this.http.get<Video>(`${this.apiUrl}/videos/${id}`);
  }

  uploadVideo(file: File): Observable<Video> {
    const formData = new FormData();
    formData.append('video', file);
    return this.http.post<Video>(`${this.apiUrl}/videos`, formData);
  }

  deleteVideo(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/videos/${id}`);
  }

  getVideoStreamUrl(filename: string): string {
    return `${this.apiUrl}/videos/stream/${filename}`;
  }

  getNotes(videoId: string): Observable<Note[]> {
    return this.http.get<Note[]>(`${this.apiUrl}/videos/${videoId}/notes`);
  }

  addNote(videoId: string, timestamp: number, content: string): Observable<Note> {
    return this.http.post<Note>(`${this.apiUrl}/videos/${videoId}/notes`, {
      timestamp,
      content
    });
  }

  updateNote(noteId: string, content: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/notes/${noteId}`, { content });
  }

  deleteNote(noteId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/notes/${noteId}`);
  }
}
