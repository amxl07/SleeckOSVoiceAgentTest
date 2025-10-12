# 🔄 n8n Workflow Setup for VAPI Integration

## Overview

This guide helps you set up the n8n workflow that connects VAPI to your backend.

---

## 📋 Workflow Structure

```
┌────────────────────────────────────────────────────────────────────────┐
│                          n8n WORKFLOW                                   │
│                                                                          │
│  [1] Webhook Trigger                                                    │
│       ↓                                                                  │
│  [2] Parse VAPI Payload (Set/Expression nodes)                          │
│       ↓                                                                  │
│  [3] Switch (Route by action)                                           │
│       ├─→ check-availability → [4a] HTTP Request to Backend             │
│       ├─→ book → [4b] HTTP Request to Backend                           │
│       ├─→ reschedule → [4c] HTTP Request to Backend (future)            │
│       └─→ cancel → [4d] HTTP Request to Backend (future)                │
│            ↓                                                             │
│  [5] Format Response                                                    │
│       ↓                                                                  │
│  [6] Respond to Webhook                                                 │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 🔧 Step-by-Step Configuration

### Step 1: Create Webhook Trigger

1. Add a **Webhook** node to your workflow
2. Configure:
   - **HTTP Method:** POST
   - **Path:** `/webhook/dental-clinic-demo-youtube` (or your preferred path)
   - **Authentication:** None (or add API key for security)
   - **Response Mode:** "When Last Node Finishes"

3. Your webhook URL will be:
   ```
   https://n8n.marketingagentc.com/webhook/dental-clinic-demo-youtube
   ```

4. Copy this URL and add it to your VAPI assistant configuration:
   - VAPI Dashboard → Assistant → Server Settings → Server URL

---

### Step 2: Parse VAPI Payload

Add a **Set** node to extract key fields:

**Node: "Parse VAPI Data"**

| Key | Value (Expression) |
|-----|-------------------|
| `action` | `{{ $json.message.toolCalls[0].function.name }}` |
| `arguments` | `{{ $json.message.toolCalls[0].function.arguments }}` |
| `name` | `{{ $json.message.toolCalls[0].function.arguments.name }}` |
| `email` | `{{ $json.message.toolCalls[0].function.arguments.email }}` |
| `timezone` | `{{ $json.message.toolCalls[0].function.arguments.timezone }}` |
| `scheduled_datetime` | `{{ $json.message.toolCalls[0].function.arguments.scheduled_datetime }}` |
| `requested_date` | `{{ $json.message.toolCalls[0].function.arguments.requested_date }}` |

> **Note:** VAPI sends tool calls in the `message.toolCalls` array. Adjust paths based on actual payload structure.

---

### Step 3: Route by Action

Add a **Switch** node to route different actions:

**Node: "Route by Action"**

**Mode:** Rules

**Rules:**

| Rule # | Condition | Output |
|--------|-----------|--------|
| 1 | `{{ $json.action }}` equals `check-availability` | Route 0 |
| 2 | `{{ $json.action }}` equals `book` | Route 1 |
| 3 | `{{ $json.action }}` equals `reschedule` | Route 2 |
| 4 | `{{ $json.action }}` equals `cancel` | Route 3 |

---

### Step 4a: HTTP Request - Check Availability

**Node: "Call Backend - Check Availability"**

**Settings:**
- **Method:** POST
- **URL:** `https://yourdomain.com/api/vapi/webhook`
- **Authentication:** None (or add Bearer token if needed)
- **Send Body:** Yes
- **Body Content Type:** JSON
- **Specify Body:** Using JSON

**JSON Body:**
```json
{
  "action": "check-availability",
  "meeting_type": "{{ $json.meeting_type || 'discovery' }}",
  "requested_date": "{{ $json.requested_date }}",
  "timezone": "{{ $json.timezone }}",
  "name": "{{ $json.name }}",
  "email": "{{ $json.email }}"
}
```

---

### Step 4b: HTTP Request - Book Meeting

**Node: "Call Backend - Book"**

**Settings:**
- **Method:** POST
- **URL:** `https://yourdomain.com/api/vapi/webhook`
- **Authentication:** None (or add Bearer token if needed)
- **Send Body:** Yes
- **Body Content Type:** JSON
- **Specify Body:** Using JSON

**JSON Body:**
```json
{
  "action": "book",
  "meeting_type": "{{ $json.meeting_type || 'discovery' }}",
  "scheduled_datetime": "{{ $json.scheduled_datetime }}",
  "timezone": "{{ $json.timezone }}",
  "duration": "{{ $json.duration || '45m' }}",
  "name": "{{ $json.name }}",
  "email": "{{ $json.email }}",
  "notes": "{{ $json.notes }}"
}
```

---

### Step 5: Format Response for VAPI

Add a **Set** node to format the response:

**Node: "Format VAPI Response"**

For **check-availability** route:
```json
{
  "results": [
    {
      "toolCallId": "{{ $json.toolCallId }}",
      "result": {
        "success": true,
        "available_slots": "{{ $json.available_slots }}",
        "message": "Here are the available time slots"
      }
    }
  ]
}
```

For **book** route:
```json
{
  "results": [
    {
      "toolCallId": "{{ $json.toolCallId }}",
      "result": {
        "success": true,
        "booking_id": "{{ $json.booking_id }}",
        "calendly_url": "{{ $json.calendly_url }}",
        "message": "{{ $json.confirmation_message }}"
      }
    }
  ]
}
```

> **Note:** Check VAPI's tool result format in their documentation. The structure may vary.

---

### Step 6: Respond to Webhook

Add a **Respond to Webhook** node:

**Node: "Send Response to VAPI"**

**Settings:**
- **Respond With:** JSON
- **Response Body:** `{{ $json }}`
- **Response Code:** 200
- **Response Headers:**
  - `Content-Type: application/json`

---

## 🔍 Testing Your Workflow

### Test with curl

```bash
# Test check-availability
curl -X POST https://n8n.marketingagentc.com/webhook/dental-clinic-demo-youtube \
  -H "Content-Type: application/json" \
  -d '{
    "message": {
      "toolCalls": [{
        "id": "test-123",
        "function": {
          "name": "check-availability",
          "arguments": {
            "meeting_type": "discovery",
            "requested_date": "2025-10-15",
            "timezone": "America/New_York",
            "name": "John Doe",
            "email": "john@test.com"
          }
        }
      }]
    }
  }'
```

Expected response:
```json
{
  "results": [{
    "toolCallId": "test-123",
    "result": {
      "success": true,
      "available_slots": ["9:00 AM", "10:30 AM", "2:00 PM"],
      "message": "Here are the available time slots"
    }
  }]
}
```

---

## 🛠️ Advanced Configuration

### Add Authentication

**Option 1: API Key in Headers**

In HTTP Request nodes, add:
- **Header Name:** `X-API-Key`
- **Header Value:** `your-secret-api-key`

Update your backend to validate:
```typescript
app.post("/api/vapi/webhook", (req, res) => {
  const apiKey = req.headers['x-api-key'];
  if (apiKey !== process.env.N8N_API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  // ... rest of handler
});
```

---

### Add Error Handling

Add an **If** node after each HTTP Request:

**Node: "Check Backend Success"**

**Condition:**
- `{{ $json.success }}` equals `true`

**If false:**
- Add a **Set** node to format error response
- Return error to VAPI

---

### Add Logging

Add a **Webhook** node (optional) to log all requests:

**Node: "Log to External Service"**

- Send payload to your logging service (e.g., Datadog, LogRocket)
- Useful for debugging VAPI interactions

---

## 📊 Monitoring

### Check Workflow Executions

1. Go to n8n Dashboard: https://n8n.marketingagentc.com
2. Click on **Executions** tab
3. Filter by workflow name
4. View execution details, input/output data

### Common Issues

**Issue: Workflow not triggering**
- Solution: Check VAPI assistant server URL is correct
- Verify n8n workflow is active (toggle on)

**Issue: HTTP Request fails**
- Solution: Check your backend URL is accessible from n8n
- Verify backend endpoint `/api/vapi/webhook` exists
- Check backend logs for errors

**Issue: VAPI doesn't receive response**
- Solution: Ensure "Respond to Webhook" node is connected
- Verify response format matches VAPI's expected structure

---

## 🚀 Production Checklist

- [ ] Workflow is active (toggled on)
- [ ] Webhook URL is configured in VAPI assistant
- [ ] Backend URL is correct and accessible
- [ ] Error handling is implemented
- [ ] Authentication is configured (if needed)
- [ ] Test end-to-end booking flow
- [ ] Monitor executions for errors
- [ ] Set up alerts for failed executions

---

## 📚 Resources

- **n8n Documentation:** https://docs.n8n.io
- **VAPI Tool Calling Guide:** https://docs.vapi.ai/tools
- **Webhook Trigger:** https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/

---

## ✅ Success Indicators

Your n8n workflow is working correctly when:

1. ✅ Workflow executions appear in dashboard
2. ✅ Backend receives webhook calls with correct data
3. ✅ VAPI receives responses and continues conversation
4. ✅ Bookings are created successfully in database
5. ✅ No error executions in n8n logs

---

**Workflow setup complete!** 🎉

Your n8n workflow now bridges VAPI and your backend, enabling seamless voice-to-booking automation.
