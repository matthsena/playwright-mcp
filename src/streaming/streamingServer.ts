/**
 * Copyright (c) Microsoft Corporation.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { WebSocketServer, WebSocket } from 'ws';
import { createServer } from 'http';
import type { Page } from 'playwright';

export interface StreamingOptions {
  port?: number;
  interval?: number;
  quality?: number;
  type?: 'png' | 'jpeg';
}

export class BrowserStreamingServer {
  private wss: WebSocketServer | null = null;
  private server: any = null;
  private streamingInterval: NodeJS.Timeout | null = null;
  private page: Page | null = null;
  private clients = new Set<WebSocket>();
  private isStreaming = false;
  
  private options: Required<StreamingOptions>;

  constructor(options: StreamingOptions = {}) {
    this.options = {
      port: options.port || 8080,
      interval: options.interval || 1000,
      quality: options.quality || 80,
      type: options.type || 'jpeg'
    };
  }

  async start(page: Page): Promise<void> {
    this.page = page;
    
    this.server = createServer();
    this.wss = new WebSocketServer({ server: this.server });

    this.wss.on('connection', (ws: WebSocket) => {
      console.log('Client connected to streaming server');
      this.clients.add(ws);

      ws.on('close', () => {
        console.log('Client disconnected from streaming server');
        this.clients.delete(ws);
        if (this.clients.size === 0) {
          this.stopStreaming();
        }
      });

      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        this.clients.delete(ws);
      });

      if (!this.isStreaming) {
        this.startStreaming();
      }
    });

    return new Promise((resolve, reject) => {
      this.server.listen(this.options.port, (err: any) => {
        if (err) {
          reject(err);
        } else {
          console.log(`Browser streaming server started on port ${this.options.port}`);
          resolve();
        }
      });
    });
  }

  private startStreaming(): void {
    if (this.isStreaming || !this.page) return;
    
    this.isStreaming = true;
    console.log(`Starting browser streaming with ${this.options.interval}ms interval`);

    this.streamingInterval = setInterval(async () => {
      if (!this.page || this.clients.size === 0) {
        this.stopStreaming();
        return;
      }

      try {
        const screenshot = await this.page.screenshot({
          type: this.options.type,
          quality: this.options.type === 'jpeg' ? this.options.quality : undefined,
          timeout: 10000, // 10 second timeout instead of default 5 seconds
        });

        const message = JSON.stringify({
          type: 'screenshot',
          data: screenshot.toString('base64'),
          timestamp: Date.now(),
          format: this.options.type
        });

        this.clients.forEach((client) => {
          if (client.readyState === WebSocket.OPEN) {
            client.send(message);
          } else {
            this.clients.delete(client);
          }
        });
      } catch (error) {
        console.error('Error taking screenshot for streaming:', error);
      }
    }, this.options.interval);
  }

  private stopStreaming(): void {
    if (!this.isStreaming) return;
    
    this.isStreaming = false;
    if (this.streamingInterval) {
      clearInterval(this.streamingInterval);
      this.streamingInterval = null;
    }
    console.log('Stopped browser streaming');
  }

  async stop(): Promise<void> {
    this.stopStreaming();
    
    this.clients.forEach((client) => {
      client.close();
    });
    this.clients.clear();

    if (this.wss) {
      this.wss.close();
      this.wss = null;
    }

    if (this.server) {
      return new Promise((resolve) => {
        this.server.close(() => {
          console.log('Browser streaming server stopped');
          resolve();
        });
      });
    }
  }

  getStreamingUrl(): string {
    return `ws://localhost:${this.options.port}`;
  }

  isRunning(): boolean {
    return this.wss !== null;
  }

  getClientCount(): number {
    return this.clients.size;
  }
}