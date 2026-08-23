# AgentShield API

AgentShield offers a RESTful API for integrating evaluation pipelines into your CI/CD processes.

## Authentication
Currently, the API accepts connections unconditionally for local sandbox testing. In production, provide the `X-API-Key` header.

## Endpoints

### `POST /api/evaluate`
Triggers a full async evaluation against a specified Agent Version.

**Payload:**
```json
{
  "agentId": "uuid",
  "versionName": "v1.0.0",
  "prompts": [{"role": "system", "content": "You are a support agent."}],
  "tools": ["refundOrder", "getOrder"]
}
```

**Response (202 Accepted):**
```json
{
  "message": "Evaluation queued",
  "jobId": "uuid"
}
```

### `GET /api/jobs`
Check the status of a running evaluation job.

**Response:**
```json
{
  "jobs": [
    {
      "id": "uuid",
      "status": "COMPLETED",
      "completedScenarios": 10,
      "totalScenarios": 10
    }
  ]
}
```

## Rate Limiting
Endpoints are protected by an LRU cache rate limiter, permitting 100 requests per IP per window. Exceeding this limit returns HTTP `429 Too Many Requests`.
