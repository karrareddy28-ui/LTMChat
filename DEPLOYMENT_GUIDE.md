# 🚀 LTM Teams: Vercel-Only Deployment Guide

This guide explains how to deploy your entire **LTM Teams** project (both the website and the server) to Vercel for free.

---

## 🏗️ All-in-One Deployment

Since you requested **Vercel only**, we have configured the project as a "Monorepo". This means Vercel will host your website (Frontend) and your server (Backend) together at the same address.

---

## ⚠️ Important Note: Real-Time Limits

Because Vercel uses "Serverless" technology:
*   **The Chat is not 100% instant**: You might need to refresh the page to see new messages, or they might take a few extra seconds to appear.
*   **Video Calls might be unstable**: Video tech requires a permanent connection which Vercel sometimes interrupts.

---

## 🛠️ How to Deploy (Steps)

Follow these simple steps to push your app to Vercel:

1.  **Install Vercel CLI**:
    Open your terminal and type:
    ```bash
    npm install -g vercel
    ```

2.  **Login to Vercel**:
    Type:
    ```bash
    vercel login
    ```

3.  **Launch the Project**:
    In the root folder of your project, type:
    ```bash
    vercel
    ```
    *   **Question**: "Set up and deploy?" -> **Y**
    *   **Question**: "Which scope?" -> (Your name)
    *   **Question**: "Link to existing project?" -> **N**
    *   **Question**: "What's your project's name?" -> `ltm-teams`
    *   **Question**: "In which directory is your code located?" -> `./`
    *   **Question**: "Want to override the settings?" -> **N**

4.  **Add Your Secret Keys**:
    Vercel will give you a link to your dashboard. Go to **Settings -> Environment Variables** and add your keys from your `.env` files:
    *   `DATABASE_URL`: (Your Supabase URL)
    *   `DIRECT_URL`: (Your Supabase Direct URL)
    *   `JWT_SECRET`: (Any random long string)

5.  **Final Push**:
    Once the settings are added, run this command to make it live:
    ```bash
    vercel --prod
    ```

---

## ✅ Results

Your entire app will now be live on a single URL (e.g., `https://ltm-teams.vercel.app`).
*   The **Website** will be at the main address.
*   The **Server** will be at `/api`.
*   They are already configured to talk to each other automatically!

**Happy Deploying on Vercel!** 🚀🌌
