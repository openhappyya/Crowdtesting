import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VideoService } from './services/video.service';
import { Video, Note } from './models/video.model';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="app-container">
      <header class="app-header">
        <h1>🎬 舞蹈练习复盘工具</h1>
        <p class="subtitle">记录每一个进步的瞬间</p>
      </header>

      <div class="main-content">
        <aside class="video-list-panel" *ngIf="!selectedVideo">
          <div class="panel-header">
            <h2>视频列表</h2>
            <label class="upload-btn">
              <input type="file" accept=".mp4,.mov,.avi,.webm" (change)="onFileSelect($event)" hidden>
              <span>+ 上传视频</span>
            </label>
          </div>
          
          <div class="video-list" *ngIf="videos.length > 0">
            <div 
              class="video-item" 
              *ngFor="let video of videos"
              (click)="selectVideo(video)"
            >
              <div class="video-thumbnail">
                <span class="play-icon">▶</span>
              </div>
              <div class="video-info">
                <h3>{{ video.original_name }}</h3>
                <p class="video-date">{{ formatDate(video.created_at) }}</p>
              </div>
              <button 
                class="delete-btn" 
                (click)="$event.stopPropagation(); deleteVideo(video.id)"
                title="删除视频"
              >
                ×
              </button>
            </div>
          </div>
          
          <div class="empty-state" *ngIf="videos.length === 0 && !loading">
            <p>暂无视频</p>
            <p class="hint">点击上方按钮上传第一个视频</p>
          </div>
          
          <div class="loading" *ngIf="loading">
            <p>加载中...</p>
          </div>
        </aside>

        <div class="player-section" *ngIf="selectedVideo">
          <button class="back-btn" (click)="goBack()">← 返回列表</button>
          
          <div class="video-title-bar">
            <h2>{{ selectedVideo.original_name }}</h2>
          </div>

          <div class="video-container">
            <video 
              #videoPlayer
              class="video-player"
              [src]="videoStreamUrl"
              (timeupdate)="onTimeUpdate()"
              (loadedmetadata)="onVideoLoaded()"
              controls
            >
              您的浏览器不支持视频播放
            </video>
            
            <div class="note-marker-container" *ngIf="videoDuration > 0">
              <div 
                class="note-marker" 
                *ngFor="let note of notes"
                [style.left.%]="(note.timestamp / videoDuration) * 100"
                (click)="jumpToNote(note)"
                title="{{ note.content }}"
              ></div>
            </div>
          </div>

          <div class="controls-bar">
            <div class="current-time">
              当前时间: <span class="time-display">{{ formatTime(currentTime) }}</span>
            </div>
            <button class="add-note-btn" (click)="openNoteModal()">
              📝 添加笔记
            </button>
          </div>
        </div>

        <aside class="notes-panel" *ngIf="selectedVideo">
          <div class="panel-header">
            <h2>复盘笔记 ({{ notes.length }})</h2>
          </div>
          
          <div class="notes-list" *ngIf="notes.length > 0">
            <div 
              class="note-item" 
              *ngFor="let note of notes; let i = index"
              [class.active]="selectedNote?.id === note.id"
              (click)="jumpToNote(note)"
            >
              <div class="note-header">
                <span class="note-index">#{{ i + 1 }}</span>
                <span class="note-timestamp">{{ formatTime(note.timestamp) }}</span>
              </div>
              <p class="note-content">{{ note.content }}</p>
              <div class="note-actions">
                <button class="edit-btn" (click)="$event.stopPropagation(); editNote(note)" title="编辑">
                  ✏️
                </button>
                <button class="delete-btn" (click)="$event.stopPropagation(); deleteNote(note.id)" title="删除">
                  🗑️
                </button>
              </div>
            </div>
          </div>
          
          <div class="empty-state" *ngIf="notes.length === 0 && !notesLoading">
            <p>暂无笔记</p>
            <p class="hint">播放视频时点击"添加笔记"记录复盘内容</p>
          </div>
          
          <div class="loading" *ngIf="notesLoading">
            <p>加载笔记中...</p>
          </div>
        </aside>
      </div>

      <div class="modal-overlay" *ngIf="showNoteModal" (click)="closeNoteModal()">
        <div class="modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>{{ editingNote ? '编辑笔记' : '添加笔记' }}</h3>
            <button class="close-btn" (click)="closeNoteModal()">×</button>
          </div>
          
          <div class="modal-body">
            <div class="time-info">
              <span class="label">时间点:</span>
              <span class="time">{{ formatTime(noteTimestamp) }}</span>
            </div>
            
            <div class="form-group">
              <label for="noteContent">笔记内容</label>
              <textarea 
                id="noteContent"
                [(ngModel)]="noteContent"
                placeholder="例如：这里抢拍了、手部发力不对..."
                rows="4"
                (keydown.enter)="$event.preventDefault(); saveNote()"
                autofocus
              ></textarea>
            </div>
          </div>
          
          <div class="modal-footer">
            <button class="cancel-btn" (click)="closeNoteModal()">取消</button>
            <button class="save-btn" (click)="saveNote()" [disabled]="!noteContent.trim()">
              {{ editingNote ? '保存修改' : '添加笔记' }}
            </button>
          </div>
        </div>
      </div>

      <div class="toast" *ngIf="toastMessage" [class.success]="toastType === 'success'" [class.error]="toastType === 'error'">
        {{ toastMessage }}
      </div>
    </div>
  `,
  styles: [`
    .app-container {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }

    .app-header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 20px 30px;
      text-align: center;
    }

    .app-header h1 {
      font-size: 28px;
      margin-bottom: 5px;
    }

    .subtitle {
      font-size: 14px;
      opacity: 0.9;
    }

    .main-content {
      flex: 1;
      display: flex;
      overflow: hidden;
    }

    .video-list-panel {
      width: 320px;
      background: white;
      border-right: 1px solid #e0e0e0;
      display: flex;
      flex-direction: column;
    }

    .panel-header {
      padding: 15px 20px;
      border-bottom: 1px solid #e0e0e0;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .panel-header h2 {
      font-size: 16px;
      color: #333;
    }

    .upload-btn {
      background: #667eea;
      color: white;
      padding: 8px 16px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 14px;
      transition: background 0.2s;
    }

    .upload-btn:hover {
      background: #5a6fd6;
    }

    .video-list {
      flex: 1;
      overflow-y: auto;
      padding: 10px;
    }

    .video-item {
      display: flex;
      align-items: center;
      padding: 12px;
      border-radius: 8px;
      cursor: pointer;
      transition: background 0.2s;
      position: relative;
      margin-bottom: 8px;
    }

    .video-item:hover {
      background: #f5f5f5;
    }

    .video-thumbnail {
      width: 80px;
      height: 45px;
      background: #333;
      border-radius: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-right: 12px;
      flex-shrink: 0;
    }

    .play-icon {
      color: white;
      font-size: 16px;
    }

    .video-info {
      flex: 1;
      min-width: 0;
    }

    .video-info h3 {
      font-size: 14px;
      color: #333;
      margin-bottom: 4px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .video-date {
      font-size: 12px;
      color: #999;
    }

    .delete-btn {
      background: none;
      color: #999;
      font-size: 18px;
      padding: 4px 8px;
      border-radius: 4px;
      opacity: 0;
      transition: all 0.2s;
    }

    .video-item:hover .delete-btn,
    .note-item:hover .delete-btn,
    .note-item:hover .edit-btn {
      opacity: 1;
    }

    .delete-btn:hover {
      background: #ffebee;
      color: #f44336;
    }

    .edit-btn {
      background: none;
      font-size: 14px;
      padding: 4px 8px;
      border-radius: 4px;
      opacity: 0;
      transition: all 0.2s;
      margin-right: 4px;
    }

    .edit-btn:hover {
      background: #e3f2fd;
    }

    .player-section {
      flex: 1;
      display: flex;
      flex-direction: column;
      background: #1a1a1a;
      padding: 20px;
      min-width: 0;
    }

    .back-btn {
      background: rgba(255, 255, 255, 0.1);
      color: white;
      padding: 8px 16px;
      border-radius: 6px;
      font-size: 14px;
      align-self: flex-start;
      margin-bottom: 15px;
    }

    .back-btn:hover {
      background: rgba(255, 255, 255, 0.2);
    }

    .video-title-bar {
      margin-bottom: 15px;
    }

    .video-title-bar h2 {
      color: white;
      font-size: 18px;
      font-weight: 500;
    }

    .video-container {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      min-height: 0;
    }

    .video-player {
      max-width: 100%;
      max-height: 100%;
      border-radius: 8px;
      background: #000;
    }

    .note-marker-container {
      position: absolute;
      bottom: 40px;
      left: 50%;
      transform: translateX(-50%);
      width: calc(100% - 80px);
      height: 4px;
      pointer-events: none;
    }

    .note-marker {
      position: absolute;
      width: 8px;
      height: 8px;
      background: #ff6b6b;
      border-radius: 50%;
      transform: translate(-50%, -2px);
      cursor: pointer;
      pointer-events: auto;
      box-shadow: 0 0 4px rgba(255, 107, 107, 0.5);
    }

    .note-marker:hover {
      background: #ff5252;
      transform: translate(-50%, -2px) scale(1.3);
    }

    .controls-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 15px;
      padding: 15px;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 8px;
    }

    .current-time {
      color: white;
      font-size: 14px;
    }

    .time-display {
      font-weight: 600;
      color: #667eea;
    }

    .add-note-btn {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 10px 20px;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 500;
    }

    .add-note-btn:hover {
      box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
    }

    .notes-panel {
      width: 350px;
      background: white;
      border-left: 1px solid #e0e0e0;
      display: flex;
      flex-direction: column;
    }

    .notes-list {
      flex: 1;
      overflow-y: auto;
      padding: 10px;
    }

    .note-item {
      padding: 12px;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.2s;
      margin-bottom: 8px;
      border: 2px solid transparent;
    }

    .note-item:hover {
      background: #f5f5f5;
    }

    .note-item.active {
      background: #f0f4ff;
      border-color: #667eea;
    }

    .note-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
    }

    .note-index {
      background: #667eea;
      color: white;
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 4px;
      font-weight: 600;
    }

    .note-timestamp {
      font-size: 13px;
      color: #667eea;
      font-weight: 600;
    }

    .note-content {
      font-size: 14px;
      color: #333;
      line-height: 1.5;
      word-break: break-word;
    }

    .note-actions {
      display: flex;
      justify-content: flex-end;
      margin-top: 8px;
    }

    .empty-state {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: #999;
      padding: 40px 20px;
      text-align: center;
    }

    .empty-state .hint {
      font-size: 12px;
      margin-top: 8px;
    }

    .loading {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #999;
    }

    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }

    .modal {
      background: white;
      border-radius: 12px;
      width: 90%;
      max-width: 500px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px;
      border-bottom: 1px solid #e0e0e0;
    }

    .modal-header h3 {
      font-size: 18px;
      color: #333;
    }

    .close-btn {
      background: none;
      font-size: 24px;
      color: #999;
      padding: 0;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
    }

    .close-btn:hover {
      background: #f5f5f5;
      color: #333;
    }

    .modal-body {
      padding: 20px;
    }

    .time-info {
      display: flex;
      align-items: center;
      margin-bottom: 20px;
      padding: 12px;
      background: #f5f5f5;
      border-radius: 8px;
    }

    .time-info .label {
      font-size: 14px;
      color: #666;
      margin-right: 10px;
    }

    .time-info .time {
      font-size: 18px;
      font-weight: 600;
      color: #667eea;
    }

    .form-group label {
      display: block;
      font-size: 14px;
      color: #333;
      margin-bottom: 8px;
      font-weight: 500;
    }

    .form-group textarea {
      width: 100%;
      padding: 12px;
      border: 2px solid #e0e0e0;
      border-radius: 8px;
      font-size: 14px;
      resize: vertical;
      transition: border-color 0.2s;
    }

    .form-group textarea:focus {
      border-color: #667eea;
    }

    .modal-footer {
      display: flex;
      justify-content: flex-end;
      padding: 15px 20px;
      border-top: 1px solid #e0e0e0;
      gap: 10px;
    }

    .cancel-btn {
      padding: 10px 20px;
      border-radius: 6px;
      font-size: 14px;
      background: #f5f5f5;
      color: #333;
    }

    .cancel-btn:hover {
      background: #e0e0e0;
    }

    .save-btn {
      padding: 10px 20px;
      border-radius: 6px;
      font-size: 14px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      font-weight: 500;
    }

    .save-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .toast {
      position: fixed;
      bottom: 30px;
      left: 50%;
      transform: translateX(-50%);
      padding: 12px 24px;
      border-radius: 8px;
      color: white;
      font-size: 14px;
      z-index: 2000;
      animation: fadeInUp 0.3s ease;
    }

    .toast.success {
      background: #4caf50;
    }

    .toast.error {
      background: #f44336;
    }

    @keyframes fadeInUp {
      from {
        opacity: 0;
        transform: translateX(-50%) translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
    }
  `]
})
export class AppComponent {
  videos: Video[] = [];
  selectedVideo: Video | null = null;
  notes: Note[] = [];
  selectedNote: Note | null = null;
  
  videoStreamUrl = '';
  currentTime = 0;
  videoDuration = 0;
  
  loading = false;
  notesLoading = false;
  
  showNoteModal = false;
  noteTimestamp = 0;
  noteContent = '';
  editingNote: Note | null = null;
  
  toastMessage = '';
  toastType: 'success' | 'error' = 'success';
  toastTimeout: any;

  constructor(private videoService: VideoService) {}

  ngOnInit() {
    this.loadVideos();
  }

  loadVideos() {
    this.loading = true;
    this.videoService.getVideos().subscribe({
      next: (videos) => {
        this.videos = videos;
        this.loading = false;
      },
      error: () => {
        this.showToast('加载视频列表失败', 'error');
        this.loading = false;
      }
    });
  }

  onFileSelect(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.uploadVideo(file);
    }
    input.value = '';
  }

  uploadVideo(file: File) {
    this.loading = true;
    this.videoService.uploadVideo(file).subscribe({
      next: (video) => {
        this.videos.unshift(video);
        this.showToast('视频上传成功', 'success');
        this.loading = false;
      },
      error: () => {
        this.showToast('视频上传失败', 'error');
        this.loading = false;
      }
    });
  }

  selectVideo(video: Video) {
    this.selectedVideo = video;
    this.videoStreamUrl = this.videoService.getVideoStreamUrl(video.filename);
    this.loadNotes(video.id);
  }

  goBack() {
    this.selectedVideo = null;
    this.notes = [];
    this.videoStreamUrl = '';
    this.currentTime = 0;
    this.videoDuration = 0;
  }

  deleteVideo(id: string) {
    if (confirm('确定要删除这个视频吗？相关的笔记也会被删除。')) {
      this.videoService.deleteVideo(id).subscribe({
        next: () => {
          this.videos = this.videos.filter(v => v.id !== id);
          this.showToast('视频已删除', 'success');
        },
        error: () => {
          this.showToast('删除失败', 'error');
        }
      });
    }
  }

  loadNotes(videoId: string) {
    this.notesLoading = true;
    this.videoService.getNotes(videoId).subscribe({
      next: (notes) => {
        this.notes = notes;
        this.notesLoading = false;
      },
      error: () => {
        this.showToast('加载笔记失败', 'error');
        this.notesLoading = false;
      }
    });
  }

  onTimeUpdate() {
    const video = document.querySelector('video') as HTMLVideoElement;
    if (video) {
      this.currentTime = video.currentTime;
    }
  }

  onVideoLoaded() {
    const video = document.querySelector('video') as HTMLVideoElement;
    if (video) {
      this.videoDuration = video.duration;
    }
  }

  openNoteModal(note?: Note) {
    if (note) {
      this.editingNote = note;
      this.noteTimestamp = note.timestamp;
      this.noteContent = note.content;
    } else {
      this.editingNote = null;
      this.noteTimestamp = this.currentTime;
      this.noteContent = '';
    }
    this.showNoteModal = true;
  }

  closeNoteModal() {
    this.showNoteModal = false;
    this.editingNote = null;
    this.noteContent = '';
  }

  saveNote() {
    if (!this.noteContent.trim() || !this.selectedVideo) return;

    if (this.editingNote) {
      this.videoService.updateNote(this.editingNote.id, this.noteContent).subscribe({
        next: () => {
          const index = this.notes.findIndex(n => n.id === this.editingNote!.id);
          if (index !== -1) {
            this.notes[index].content = this.noteContent;
          }
          this.showToast('笔记已更新', 'success');
          this.closeNoteModal();
        },
        error: () => {
          this.showToast('更新失败', 'error');
        }
      });
    } else {
      this.videoService.addNote(this.selectedVideo.id, this.noteTimestamp, this.noteContent).subscribe({
        next: (note) => {
          this.notes.push(note);
          this.notes.sort((a, b) => a.timestamp - b.timestamp);
          this.showToast('笔记已添加', 'success');
          this.closeNoteModal();
        },
        error: () => {
          this.showToast('添加失败', 'error');
        }
      });
    }
  }

  editNote(note: Note) {
    this.openNoteModal(note);
  }

  deleteNote(noteId: string) {
    if (confirm('确定要删除这条笔记吗？')) {
      this.videoService.deleteNote(noteId).subscribe({
        next: () => {
          this.notes = this.notes.filter(n => n.id !== noteId);
          this.showToast('笔记已删除', 'success');
        },
        error: () => {
          this.showToast('删除失败', 'error');
        }
      });
    }
  }

  jumpToNote(note: Note) {
    this.selectedNote = note;
    const video = document.querySelector('video') as HTMLVideoElement;
    if (video) {
      video.currentTime = note.timestamp;
      video.play();
    }
  }

  formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  formatDate(dateStr?: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  showToast(message: string, type: 'success' | 'error') {
    this.toastMessage = message;
    this.toastType = type;
    
    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout);
    }
    
    this.toastTimeout = setTimeout(() => {
      this.toastMessage = '';
    }, 3000);
  }
}
