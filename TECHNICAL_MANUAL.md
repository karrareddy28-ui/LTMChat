# 📘 LTM Teams: Technical Communication Manual

This manual explains how the different parts of **LTM Teams** talk to each other. In professional developer terms, this is the **API Documentation**, but we've kept it simple.

---

## 📡 The "Conversation": How Front talks to Back

The app works by sending small "digital letters" (called JSON) between the website you see and the server (the brain). Here is what those letters look like:

### 1. 🔐 Authentication (Logging In)
*   **The Request**: "Hey, I'm Saket, and here is my password. Can I come in?"
*   **The Response**: "Yes! Here is a digital **Badge** (Token). Show this badge every time you want to send a message so I know it's really you."
*   **File**: `backend/src/routes/auth.js`

### 2. 📧 Messaging (Sending & Receiving)
*   **The Request**: "I want to send 'Hello Team!' to the #marketing channel."
*   **The Response**: "Got it! I've saved it in the memory and I'm sending it to everyone else's screen right now."
*   **File**: `backend/src/routes/messages.js`

### 3. ✅ Tasks (Managing Work)
*   **The Request**: "Create a new task called 'Fix Video Bug' and give it to the lead developer."
*   **The Response**: "Done! I've added it to the Task Board and sent a notification to the developer."
*   **File**: `backend/src/routes/tasks.js`

### 📹 Video Signaling (The Handshake)
When you start a video call, the two computers can't just talk directly. They need a "Middle Man" to introduce them.
1.  **Caller**: "I want to call John. Here is my digital address."
2.  **Server**: "Hey John, someone is calling you. Here is their address."
3.  **John**: "Accepted! Here is my address."
4.  **Server**: "Great, you two can talk directly now!"
*   **Tech**: WebRTC & Socket.io.

---

## 🏗️ How Data is Organized (The Schemas)

We keep our data in clean "Folders" (Models). Here is the simplest version of what each folder contains:

*   **Users**: Name, Email, Password (Scrambled!), Avatar photo.
*   **Channels**: Name (like #general), Description, and a list of who is inside.
*   **Messages**: The text content, who sent it, and which channel it belongs to.
*   **Calls**: Type (Video/Voice), Status (Active/Ended), and who participated.
*   **Tasks**: Title, Description, Status (Done/Todo), and the Due Date.

---

## 🛠️ Developer "Best Practices" in this Project

We follow these rules to keep the code clean:
1.  **Don't Repeat Yourself**: We use "Services" to handle heavy math or logic so we can reuse them in different parts of the app.
2.  **Safety First**: We use "Middleware" to check if a user is allowed to see a certain channel before we show them the messages.
3.  **Real-Time Everything**: We use "Sockets" so you never have to hit the "Refresh" button. Changes happen as they occur.

---

**This manual is perfect for any new developer joining the team!** 🛠️📂
