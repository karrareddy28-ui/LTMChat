# 🏢 LTM Teams: The Complete Simple Guide

Welcome to the **LTM Teams** documentation! This guide explains how this powerful communication platform works using simple, easy-to-understand language.

---

## 🌟 What is LTM Teams?

**LTM Teams** is an all-in-one workspace for companies and teams. Think of it as a mix of **Slack** (for chatting), **Microsoft Teams** (for video calls), and **Trello** (for managing tasks). 

It helps teammates talk to each other, see each other in video meetings, and keep track of their projects all in one place.

---

## 🚀 Key Features

### 1. 💬 Messaging (Chat)
*   **Channels**: These are like "rooms" for specific topics (e.g., #marketing, #developers). Anyone in the room can see the messages.
*   **Direct Messages (DMs)**: These are private, 1-on-1 chats between you and another person.
*   **Threads**: You can reply to a specific message to keep the conversation organized.
*   **Reactions**: You can add emojis (like a thumbs up 👍) to any message.

### 2. 📹 Video & Voice Calls
*   **Instant Meetings**: You can start a video call directly inside a chat.
*   **Seeing & Hearing**: The app uses your camera and microphone so you can have face-to-face meetings from anywhere.
*   **Call History**: The app keeps track of when calls started, who joined, and if a call was missed.

### 3. ✅ Task Management
*   **Task Boards**: A digital "To-Do" list for the team.
*   **Assignments**: You can give a task to a specific person.
*   **Deadlines**: Set "Due Dates" so everyone knows when work needs to be finished.
*   **Status**: Mark tasks as "To Do", "In Progress", or "Done".

### 4. 📂 Files & Storage
*   **Attachments**: You can upload photos, documents, or PDF files to any message or task.
*   **Safe Keeping**: Files are stored securely so they don't get lost.

---

## ⚙️ How It Works (The "Hidden" Parts)

Even though the app looks simple on the outside, there are four main parts working together "under the hood":

### 🧠 1. The Brain (The Backend)
*   **Tech**: Node.js & Express.
*   **Job**: This part handles all the logic. It checks your password when you log in, saves your messages, and makes sure the right information goes to the right people.

### 🗄️ 2. The Memory (The Database)
*   **Tech**: PostgreSQL & Prisma.
*   **Job**: Think of this as a giant digital filing cabinet. Every message you send, every account created, and every task assigned is saved here permanently.

### ⚡ 3. The Real-Time Bridge (Instancy)
*   **Tech**: Socket.io.
*   **Job**: Usually, websites only update when you refresh the page. This tech acts like a "live phone line" between your screen and the server. It's why messages appear instantly the second they are sent.

### 🎥 4. The Video Messenger
*   **Tech**: WebRTC (SimplePeer).
*   **Job**: This allows your computer to send video and sound directly to another person's computer without lagging through a slow server.

---

## 📂 Project Folder Guide

Here is what the folders in this project actually do:

*   **`backend/`**: The "Brain" of the app. It contains the code that runs on the server.
*   **`frontend/`**: The "Face" of the app. It contains the code for everything you see and click on.
*   **`prisma/`**: The "Blueprints" for the database. It describes how the digital filing cabinet is organized.
*   **`uploads/`**: Where the app stores files and photos you upload.
*   **`docker-compose.yml`**: A "starter kit" that helps set up the database and other tools automatically.

---

## 🛠️ Performance & Setup

1.  **Preparation**: Make sure you have **Node.js** installed.
2.  **Secret Keys**: Both the backend and frontend have `.env` files. These are like "keys" to the database and services.
3.  **To Start**:
    *   Open your terminal in the root folder.
    *   Type `npm run install:all` to set everything up.
    *   Type `npm run dev` to start the app.
4.  **Visit**: Go to `http://localhost:5173` in your browser.

---

## 🎓 Simple Glossary

*   **API**: A service that lets the "Brain" talk to the "Face".
*   **Database**: Where information is saved forever.
*   **Frontend**: The buttons, colors, and text you see.
*   **Backend**: The calculations and logic you don't see.
*   **Real-time**: Happening "right now" without needing to wait or refresh.
*   **WebRTC**: The technology that makes video calls possible in a browser.

---

**Now you're an LTM Teams expert!** 🚀✨
