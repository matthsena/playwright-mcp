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

import { z } from 'zod';
import { defineTabTool } from './tool.js';
import { BrowserStreamingServer } from '../streaming/streamingServer.js';

import type { StreamingOptions } from '../streaming/streamingServer.js';

let globalStreamingServer: BrowserStreamingServer | null = null;

const startStreamingSchema = z.object({
  port: z.number().optional().describe('Port for the WebSocket server. Default is 8080.'),
  interval: z.number().optional().describe('Screenshot interval in milliseconds. Default is 1000ms.'),
  quality: z.number().min(1).max(100).optional().describe('JPEG quality (1-100). Default is 80. Only applies to JPEG format.'),
  type: z.enum(['png', 'jpeg']).optional().describe('Image format for streaming. Default is jpeg for better performance.')
});

const stopStreamingSchema = z.object({});

const streamingStatusSchema = z.object({});

const startStreaming = defineTabTool({
  capability: 'core',
  schema: {
    name: 'browser_start_streaming',
    title: 'Start browser streaming',
    description: 'Start real-time streaming of the browser viewport via WebSocket. Returns the WebSocket URL for clients to connect.',
    inputSchema: startStreamingSchema,
    type: 'readOnly',
  },

  handle: async (tab, params, response) => {
    if (globalStreamingServer?.isRunning()) {
      response.addResult(`Browser streaming is already running on ${globalStreamingServer.getStreamingUrl()}`);
      response.addResult(`Active clients: ${globalStreamingServer.getClientCount()}`);
      return;
    }

    const options: StreamingOptions = {
      port: params.port || 8080,
      interval: params.interval || 1000,
      quality: params.quality || 80,
      type: params.type || 'jpeg'
    };

    try {
      globalStreamingServer = new BrowserStreamingServer(options);
      await globalStreamingServer.start(tab.page);
      
      const streamingUrl = globalStreamingServer.getStreamingUrl();
      response.addResult(`Browser streaming started successfully!`);
      response.addResult(`WebSocket URL: ${streamingUrl}`);
      response.addResult(`Format: ${options.type}`);
      response.addResult(`Interval: ${options.interval}ms`);
      if (options.type === 'jpeg') {
        response.addResult(`Quality: ${options.quality}%`);
      }
      response.addResult(`Connect your frontend to this WebSocket URL to receive real-time screenshots.`);
      
    } catch (error) {
      response.addError(`Failed to start streaming server: ${error}`);
    }
  }
});

const stopStreaming = defineTabTool({
  capability: 'core',
  schema: {
    name: 'browser_stop_streaming',
    title: 'Stop browser streaming',
    description: 'Stop the real-time browser streaming server.',
    inputSchema: stopStreamingSchema,
    type: 'readOnly',
  },

  handle: async (tab, params, response) => {
    if (!globalStreamingServer?.isRunning()) {
      response.addResult('No streaming server is currently running.');
      return;
    }

    try {
      await globalStreamingServer.stop();
      globalStreamingServer = null;
      response.addResult('Browser streaming stopped successfully.');
    } catch (error) {
      response.addError(`Failed to stop streaming server: ${error}`);
    }
  }
});

const streamingStatus = defineTabTool({
  capability: 'core',
  schema: {
    name: 'browser_streaming_status',
    title: 'Get streaming status',
    description: 'Get the current status of the browser streaming server.',
    inputSchema: streamingStatusSchema,
    type: 'readOnly',
  },

  handle: async (tab, params, response) => {
    if (!globalStreamingServer) {
      response.addResult('No streaming server instance exists.');
      return;
    }

    if (!globalStreamingServer.isRunning()) {
      response.addResult('Streaming server exists but is not running.');
      return;
    }

    const streamingUrl = globalStreamingServer.getStreamingUrl();
    const clientCount = globalStreamingServer.getClientCount();
    
    response.addResult('Streaming server is running.');
    response.addResult(`WebSocket URL: ${streamingUrl}`);
    response.addResult(`Connected clients: ${clientCount}`);
  }
});

export default [
  startStreaming,
  stopStreaming,
  streamingStatus,
];