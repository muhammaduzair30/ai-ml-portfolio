/**
 * Curated knowledge corpus loaded into Uzair.ai system prompt with Section IDs.
 * Citations are returned by the model referencing these section IDs.
 */

export const PORTFOLIO_KNOWLEDGE = `
[SECTION: #bio]
- Name: Muhammad Uzair
- Role: AI/ML R&D Engineer at VeevoTech (Peshawar, Pakistan)
- Education: Bachelor of Science in Computer Science, CECOS University of IT and Emerging Sciences (2021–2025). Graduated with Distinction, CGPA 3.74 / 4.00, Overall 92.97% across 130 credit hours.
- Availability: Open to full-time remote engineering roles globally and international relocation.
- Profiles: LinkedIn: linkedin.com/in/muhammad-uzair22 | GitHub: github.com/muhammaduzair30

[SECTION: #experience-veevotech]
- Company: VeevoTech (Peshawar, Pakistan)
- Role: AI/ML R&D Engineer (June 2026 – Present)
- Core Responsibilities:
  1. Central AI Platform (AI Wrapper): Microservices gateway powering multiple internal and client-facing applications. Built hybrid RAG workflows, semantic context buffers, LangGraph tool execution, and interruption-aware AI telephony over WebSockets.
  2. Enterprise CCTV Video Analytics: Production real-time intelligent surveillance combining D-FINE-N detection, ByteTrack tracking, facial recognition (ArcFace + MiniFASNet), and spatial polygon tripwires.

[SECTION: #case-study-central-ai]
- System: Central AI Platform & Interruption-Aware AI Telephony Gateway
- Problem: Multiple product lines were reimplementing LLM integrations with disconnected context windows and fragile API limits.
- Solution: A centralized FastAPI microservices gateway with Redis context memory, LangChain/LangGraph dynamic routing, and WebSocket full-duplex telephony.
- Audio Pipeline: 40ms sliding PCM buffers, streaming Whisper STT, Groq LPU inference, and sub-15ms AsyncIO task cancellation when user speaks over the bot.
- Result: Sub-300ms voice-to-voice turnaround, zero voice overlap during human interruption.

[SECTION: #case-study-cctv]
- System: Real-Time CCTV Surveillance & Spatial Analytics
- Problem: Traditional DeepSORT tracks fragment and swap IDs during visual occlusion or low-light video surveillance.
- Solution: ByteTrack dual-threshold Hungarian bipartite matching. Stage 1 matches high-confidence detections (conf > 0.6). Stage 2 matches low-confidence detections (0.2 < conf < 0.6) with Kalman predictions, recovering occluded individuals.
- Biometrics: SCRFD face alignment + 512D ArcFace embeddings + MiniFASNet anti-spoofing liveness check.
- Rule Engine: Polygon tripwires for virtual perimeter breach and dwell-time alerts.
- Latency: Measured ~31.5ms per frame on TensorRT FP16 (32 FPS throughput).

[SECTION: #case-study-docmind]
- System: DocMind AI — Enterprise Hybrid RAG Platform
- Problem: Pure dense vector search fails on exact part numbers, contract IDs, and rare nomenclature. Pure keyword search fails on paraphrased natural language.
- Solution: Dual indexing in PostgreSQL with pgvector (vector(384) with HNSW index) and PostgreSQL tsvector with GIN index. Results merged via Reciprocal Rank Fusion: RRF(d) = Σ 1/(60 + r_m(d)).
- Re-Ranking: Top 15 candidates re-ranked via BGE-Reranker-Base.
- Client: Built in Flutter with Riverpod state management.

[SECTION: #edge-flutter-superpower]
- Edge Engineering Advantage: Most AI engineers only write Python backends. Muhammad Uzair bridges deep learning models directly into native cross-platform clients using Flutter and Dart.
- Direct camera integration for real-time video frames (NV21 / YUV420_888).
- High-performance Dart FFI passing memory pointers directly to C++ ONNX Runtime and OpenCV without serialized memory copies.
- Single unified codebase deploying to iOS, Android, and Windows.

[SECTION: #skills]
- Deep Learning & Vision: PyTorch, D-FINE-N, YOLOv8, ByteTrack, ArcFace, SCRFD, MiniFASNet, OpenCV, TensorRT, ONNX Runtime.
- LLMs & GenAI: LangChain, LangGraph, Groq LPU, RAG, pgvector, Pinecone, Semantic Chunking, Reciprocal Rank Fusion (RRF).
- Backend & Cloud: Python, FastAPI, WebSockets, PostgreSQL, Supabase, Redis, Docker.
- Client & Edge: Flutter, Dart, Riverpod, RESTful APIs, WebRTC.

[SECTION: #contact-availability]
- Location: Peshawar, Pakistan
- Availability: Actively open to full-time remote AI/ML engineering roles and international relocation.
- Contact: Visitors can submit an inquiry through the portfolio contact form, send an email via the chat assistant confirmation dialog, or connect on LinkedIn.
`;
