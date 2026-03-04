symptom_logs fields 
{
  "_id": "...",
  "userId": "USER_ID",
  "date": "2026-02-16",
  "symptoms": ["cramps", "bloating"],
  "mood": "good | okay | low",
  "energy": 1-5,
  "sleepHours": 0-24,
  "notes": "text",
  "createdAt": "...",
  "updatedAt": "..."
}

workout_logs fields
{
  "_id": "...",
  "userId": "USER_ID",
  "date": "2026-02-16",
  "weekStart": "2026-02-09",
  "workoutId": "WORKOUT_ID",
  "status": "completed | skipped",
  "duration": 35,
  "difficulty": "low|moderate|high",
  "intensityTarget": "Low|Moderate|High",
  "phase": "Menstrual|Follicular|Ovulation|Luteal",
  "createdAt": "..."
}


articles fields
{
  "_id": "...",
  "title": "Training in the Luteal Phase",
  "phase": "Luteal | All",
  "tags": ["nutrition", "training"],
  "summary": "...",
  "content": "...long text...",
  "source": "your own writing / curated",
  "createdAt": "..."
}

