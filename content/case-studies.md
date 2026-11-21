# Flagship Production Case Studies

## Section: #case-study-central-ai
### Central AI Platform & Interruption-Aware Telephony Gateway
- **Problem**: Product lines suffered from redundant LLM integrations, erratic latency spikes, and lack of persistent memory.
- **Constraints**: Voice telephony requires <350ms turnaround; must handle speech interruption without auditory echo.
- **Architecture**: WebSocket audio chunking (40ms buffers) -> Streaming Whisper STT -> Groq LPU LLM -> Streaming Kokoro TTS.
- **Key Decision**: Asynchronous task cancellation token terminates LLM and audio generation within <15ms of human speech resumption.
- **Results**: Measured sub-300ms turnaround with zero speech overlap collisions.

## Section: #case-study-cctv
### Real-Time CCTV Surveillance & Spatial Analytics
- **Problem**: Traditional SORT trackers fail during visual occlusion (pedestrians crossing, shadows, obstacles), causing severe ID switches.
- **Architecture**: RTSP frame ingest -> D-FINE-N detector -> ByteTrack dual-threshold Hungarian matching -> ArcFace 512D face embeddings -> MiniFASNet anti-spoofing -> Polygon tripwire zone alerts.
- **Key Decision**: Preserve low-confidence detections ($0.2 < \text{conf} < 0.6$) for secondary Kalman matching rather than discarding them.
- **Results**: Measured ~31.5ms per frame (32 FPS) on TensorRT FP16 with 78% reduction in ID fragmentation.

## Section: #case-study-docmind
### DocMind AI — Hybrid RAG with Reciprocal Rank Fusion
- **Problem**: Pure dense semantic search misses exact technical serials, part numbers, and legal codes. Pure lexical search misses conceptual synonyms.
- **Architecture**: PostgreSQL with pgvector (vector(384) with HNSW) + PostgreSQL tsvector (GIN). Results fused via Reciprocal Rank Fusion:
  $$\text{RRF}(d) = \sum_{m \in \{\text{dense}, \text{sparse}\}} \frac{1}{60 + r_m(d)}$$
- **Results**: RAGAS context precision of 94.2% on benchmark document suites.
