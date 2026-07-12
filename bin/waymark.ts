#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from '../src/server.js';
import { runInit } from '../src/init.js';

const [, , command] = process.argv;

if (command === 'init') {
  const messages = runInit(process.cwd());
  for (const message of messages) {
    console.log(message);
  }
} else {
  const server = createServer(process.cwd());
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
