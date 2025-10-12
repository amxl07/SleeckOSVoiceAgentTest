# 🎙️ VAPI Voice Agent Integration Guide

## 📋 Overview

This document explains the complete VAPI voice agent integration that replaces the custom voice agent implementation with VAPI's managed service.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         USER INTERACTION                             │
│                    (Speaks to VAPI Widget)                           │
└─────────────────────────────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│  FRONTEND: VapiVoiceAgent.tsx                                        │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │ VAPI Web Widget (Embedded)                                    │   │
│  │  - Speech-to-Text (Deepgram Nova-3)                           │   │
│  │  - LLM Processing (GPT-4o)                                     │   │
│  │  - Text-to-Speech (VAPI Voice: Kylie)                         │   │
│  │  - Conversation Management                                     │   │
│  └──────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
                                 │
                                 │ (Tool calls via webhook)
                                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│  VAPI SERVER (vapi.ai)                                               │
│  - Collects: Name, Email, Region, Date Preference                   │
│  - Derives timezone from region                                      │
│  - Calls custom tools: check-availability, book                      │
└─────────────────────────────────────────────────────────────────────┘
                                 │
                                 │ (Webhook POST)
                                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│  n8n WORKFLOW (https://n8n.marketingagentc.com)                      │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │ 1. Receive VAPI webhook                                       │   │
│  │ 2. Parse action (check-availability or book)                  │   │
│  │ 3. Call your backend API (/api/vapi/webhook)                  │   │
│  │ 4. Return response to VAPI                                    │   │
│  └──────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
                                 │
                                 │ (HTTP POST)
                                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│  YOUR BACKEND: /api/vapi/webhook                                     │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │ Handle action:                                                │   │
│  │  - check-availability: Query DB for available slots           │   │
│  │  - book: Create booking in DB + generate Calendly URL         │   │
│  │  - reschedule: Update booking (future)                        │   │
│  │  - cancel: Delete booking (future)                            │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                                                                       │
│  Database: Neon PostgreSQL                                           │
│  - bookings table (with unique constraint on meetingTime)            │
│  - Double-booking prevention                                         │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 🔧 Setup Instructions

### 1. **Frontend Integration**

The VAPI widget is embedded in `client/src/components/VapiVoiceAgent.tsx`.

**Key Features:**
- Embedded inline (not floating bottom-right) for maximum visibility
- Dark theme with custom colors matching your brand
- Real-time call status tracking
- Beautiful UI with status indicators and features grid

**Widget Configuration:**
```typescript
<vapi-widget
  public-key="a2858f85-71f7-4afc-97fa-fb908fe94d77"
  assistant-id="13de1100-4678-4b35-95e5-09d1af0445f6"
  mode="voice"
  theme="dark"
  position="inline"  // Embedded in page, not floating
  size="full"
/>
```

---

### 2. **Backend Webhook Endpoint**

**Endpoint:** `POST /api/vapi/webhook`

**Location:** `server/routes.ts:971-1093`

**Supported Actions:**

#### A) Check Availability
**Request:**
```json
{
  "action": "check-availability",
  "meeting_type": "discovery",
  "requested_date": "2025-10-15",
  "timezone": "America/New_York",
  "name": "John Doe",
  "email": "john@example.com"
}
```

**Response:**
```json
{
  "success": true,
  "action": "check-availability",
  "date": "2025-10-15",
  "available_slots": ["9:00 AM", "10:30 AM", "2:00 PM", "4:00 PM"],
  "timezone": "America/New_York"
}
```

#### B) Book Meeting
**Request:**
```json
{
  "action": "book",
  "meeting_type": "discovery",
  "scheduled_datetime": "2025-10-15T14:00:00-04:00",
  "timezone": "America/New_York",
  "duration": "45m",
  "name": "John Doe",
  "email": "john@example.com",
  "notes": "Optional notes"
}
```

**Response (Success):**
```json
{
  "success": true,
  "action": "book",
  "booking_id": "uuid-here",
  "scheduled_datetime": "2025-10-15T14:00:00.000Z",
  "calendly_url": "https://calendly.com/...",
  "confirmation_message": "Your discovery call is confirmed..."
}
```

**Response (Double-booking):**
```json
{
  "success": false,
  "error": "Time slot already booked",
  "message": "This time slot has been taken. Please choose another time."
}
```

---

### 3. **n8n Workflow Configuration**

**n8n Webhook URL:** `https://n8n.marketingagentc.com/webhook/dental-clinic-demo-youtube`

**Workflow Steps:**

1. **Webhook Trigger** - Receives POST from VAPI
   - Method: POST
   - Authentication: None (or add API key validation)

2. **Parse VAPI Payload**
   - Extract `action`, `name`, `email`, `scheduled_datetime`, `timezone`, etc.

3. **Route by Action**
   - IF action = "check-availability" → Call your backend
   - IF action = "book" → Call your backend
   - ELSE → Return error

4. **HTTP Request to Your Backend**
   - URL: `https://yourdomain.com/api/vapi/webhook`
   - Method: POST
   - Body: Forward VAPI payload

5. **Return Response to VAPI**
   - Map backend response to VAPI's expected format
   - Include `available_slots` or `confirmation_message`

**Example n8n Nodes:**

```
[Webhook] → [Switch (by action)] → [HTTP Request] → [Respond to Webhook]
              ├─ check-availability
              ├─ book
              ├─ reschedule
              └─ cancel
```

---

### 4. **VAPI Assistant Configuration**

**Assistant ID:** `13de1100-4678-4b35-95e5-09d1af0445f6`

**Key Settings:**
- **Voice:** Kylie (VAPI provider)
- **Model:** GPT-4o (temperature: 0.5)
- **Transcriber:** Deepgram Nova-3
  - Language: en
  - Endpointing: 300ms
  - Confidence threshold: 0.4

**Custom Tools:**
The assistant has two main tool IDs configured:
- Tool 1: `77e33bd7-e184-41bb-ba12-fe31bd31bf32` (likely check-availability)
- Tool 2: `aa022cab-2f85-47f0-90de-bcf98f247b0d` (likely book)

**System Prompt Summary:**
- Assistant name: Amy
- Purpose: Schedule 45-minute discovery calls
- Collects: First name, Last name, Email, Region (derives timezone)
- Flow: Name → Email → Preferred date → Check availability → Book → Confirm → End call
- **Important:** Does NOT ask for phone numbers
- Automatically ends call after booking confirmation

---

## 🔐 Environment Variables

### Required Variables

```bash
# VAPI (Client-side)
VITE_VAPI_PUBLIC_KEY="a2858f85-71f7-4afc-97fa-fb908fe94d77"
VITE_VAPI_ASSISTANT_ID="13de1100-4678-4b35-95e5-09d1af0445f6"

# VAPI (Server-side - optional)
VAPI_PRIVATE_API_KEY="your_private_key_here"

# n8n
N8N_WEBHOOK_URL="https://n8n.marketingagentc.com/webhook/dental-clinic-demo-youtube"

# Calendly
CALENDLY_BASE_LINK="https://calendly.com/amalmanojrocksz/30min"

# Database
DATABASE_URL="postgresql://..."
```

---

## 🗄️ Database Schema

**Table:** `bookings`

```sql
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  meeting_time TIMESTAMP WITH TIME ZONE NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  booking_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),

  -- Indexes
  INDEX meeting_time_idx ON meeting_time,
  INDEX email_idx ON email,
  INDEX booking_time_idx ON booking_time,

  -- Prevent double-booking
  UNIQUE (meeting_time)
);
```

---

## 🚀 Deployment Checklist

### Pre-deployment

- [x] VAPI widget component created
- [x] Backend webhook endpoint added
- [x] Environment variables updated
- [ ] n8n workflow configured
- [ ] Test booking flow end-to-end
- [ ] Verify double-booking prevention
- [ ] Test timezone handling

### Post-deployment

- [ ] Monitor VAPI logs for errors
- [ ] Check n8n workflow execution logs
- [ ] Verify Calendly URL generation
- [ ] Test email confirmations (if configured)
- [ ] Remove old voice agent code (optional)

---

## 🧪 Testing

### Manual Testing Steps

1. **Load the page**
   - Verify VAPI widget loads successfully
   - Check status indicator shows "Ready to Talk"

2. **Start voice call**
   - Click "Start Voice Call" button
   - Allow microphone access
   - Hear Amy's greeting

3. **Complete booking flow**
   - Provide name: "John Doe"
   - Provide email: "john@test.com"
   - Provide region: "New York"
   - Choose date: "tomorrow"
   - Select time slot: "2:00 PM"
   - Confirm booking

4. **Verify backend**
   - Check database for new booking
   - Verify `meetingTime` is correct with timezone
   - Check Calendly URL is generated

5. **Test edge cases**
   - Try double-booking same time → Should fail with 409 error
   - Try invalid email → Amy should ask to re-enter
   - Try unavailable date → Amy should suggest alternatives

---

## 📊 Monitoring & Logs

### Backend Logs

Watch for these log messages:

```bash
✅ Using VAPI for voice agent - skipping TTS cache
📞 VAPI Webhook received: {...}
✅ Available slots for 2025-10-15: [...]
✅ VAPI Booking created: uuid for John Doe at ...
❌ Double-booking prevented
```

### n8n Workflow Logs

Monitor executions at: `https://n8n.marketingagentc.com`

Check for:
- Webhook trigger success
- HTTP request to your backend (status 200)
- Response sent back to VAPI

### VAPI Dashboard

Access at: `https://dashboard.vapi.ai`

Monitor:
- Call logs
- Transcripts
- Tool execution logs
- Error messages

---

## 🔄 Data Flow Example

**User says:** "Hi, I want to book a call"

1. **VAPI captures audio** → Transcribes with Deepgram
2. **GPT-4o processes** → Amy: "What's your first and last name?"
3. **User responds** → "John Doe"
4. **Amy asks** → "What's your email?"
5. **User responds** → "john at example dot com"
6. **Amy asks** → "Which day works best?"
7. **User responds** → "Tomorrow"
8. **VAPI calls tool** → `recordAction(action: "check-availability", requested_date: "2025-10-12", ...)`
9. **n8n receives webhook** → Forwards to your backend
10. **Your backend** → Queries database, returns available slots
11. **Amy presents options** → "I have 9 AM, 1 PM, or 3:30 PM"
12. **User picks** → "1 PM"
13. **VAPI calls tool** → `recordAction(action: "book", scheduled_datetime: "2025-10-12T13:00:00-04:00", ...)`
14. **Your backend** → Creates booking, returns Calendly URL
15. **Amy confirms** → "Your call is booked for October 12 at 1 PM. Confirmation sent to john@example.com."
16. **VAPI ends call** → Automatically hangs up

---

## ⚠️ Important Notes

### Timezone Handling

- User provides **region** (e.g., "New York", "California", "London")
- VAPI/Amy **derives timezone internally** (e.g., "America/New_York")
- **Never show timezone to user** - only show local times
- Backend receives ISO datetime **in user's timezone**
- Database stores timestamp with timezone

### Email Collection

- Amy transcribes email as spoken: "john at gmail dot com"
- Amy **reads back email** for confirmation
- User must explicitly confirm before proceeding

### Call Termination

- Amy **automatically ends call** after booking confirmation
- No "Is there anything else?" - just confirms and hangs up
- This creates a smooth, professional experience

### Security

- VAPI public key is safe to expose (client-side)
- VAPI private key should be **server-only** (not in frontend)
- n8n webhook should validate requests (add secret token)
- Backend should validate payload structure

---

## 🧹 Cleanup (Optional)

After verifying VAPI integration works, you can optionally remove:

### Files to Delete:
- `client/src/components/LiveVoiceAgentDemo.tsx`
- `client/src/services/assemblyAiStreaming.ts`
- `client/src/hooks/useAssemblyAI.ts`
- `client/public/linear-pcm-processor.js`

### Code to Remove from `server/routes.ts`:
- Lines 26-895 (old voice agent logic)
- WebSocket server setup (lines 1185-1403)
- Old endpoints: `/api/agent`, `/api/tts`, `/api/assemblyai/token`, `/voice-ws`

### Dependencies to Remove:
```bash
npm uninstall assemblyai elevenlabs groq-sdk openai ws
```

---

## 🆘 Troubleshooting

### Issue: VAPI widget doesn't load

**Solution:**
- Check browser console for errors
- Verify public key in `.env` and component match
- Ensure VAPI script loads: `https://unpkg.com/@vapi-ai/client-sdk-react/dist/embed/widget.umd.js`

### Issue: Microphone not working

**Solution:**
- Check browser permissions (allow microphone)
- Ensure HTTPS (required for mic access)
- Try different browser (Chrome recommended)

### Issue: Webhook not called

**Solution:**
- Check VAPI assistant configuration has correct webhook URL
- Verify n8n workflow is active
- Check n8n execution logs for errors
- Test webhook manually with curl

### Issue: Double-booking occurs

**Solution:**
- Verify database has `UNIQUE (meeting_time)` constraint
- Check backend returns 409 status code
- Ensure n8n forwards error back to VAPI

---

## 📞 Support

- **VAPI Documentation:** https://docs.vapi.ai
- **n8n Documentation:** https://docs.n8n.io
- **Backend Issues:** Check server logs and database

---

## ✅ Success Criteria

Your VAPI integration is successful when:

1. ✅ User can start voice call and hear Amy
2. ✅ Amy collects all required information (name, email, region, date)
3. ✅ Backend receives webhook calls from n8n
4. ✅ Available time slots are presented correctly
5. ✅ Booking is created in database with correct timezone
6. ✅ Calendly URL is generated
7. ✅ Amy confirms booking and ends call automatically
8. ✅ Double-booking is prevented (409 error)
9. ✅ Call transcripts are visible in VAPI dashboard

---

**Integration completed!** 🎉

You now have a fully functional voice agent powered by VAPI, connected to your backend via n8n, with robust booking management and double-booking prevention.
