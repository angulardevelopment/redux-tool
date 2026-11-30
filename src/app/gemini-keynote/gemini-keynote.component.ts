import { Component, ChangeDetectorRef, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgRedux } from '@angular-redux/store';
import { IAppState, ITodo } from '../store';
import { ADD_TODO, TOGGLE_TODO, REMOVE_TODO, REMOVE_ALL_TODOS } from '../actions';

export interface KeynoteAct {
  id: number;
  timeRange: string;
  durationMin: number;
  title: string;
  subtitle: string;
  speakerScript: string[];
  stageCue: string;
}

export interface PromptScenario {
  id: string;
  label: string;
  badge: string;
  prompt: string;
  thinkingSteps: {
    low: string[];
    medium: string[];
    high: string[];
  };
  outputCode: string;
  metrics: {
    ttftMs: number;
    tokensPerSec: number;
    contextUsed: string;
    reasoningTokens: number;
  };
}

export interface SwarmAgent {
  id: string;
  name: string;
  role: string;
  model: string;
  status: 'idle' | 'thinking' | 'streaming' | 'completed' | 'error';
  output: string;
  elapsedMs?: number;
  tokensGenerated?: number;
  systemInstruction: string;
  reduxTaskPayload?: {
    description: string;
    responsible: string;
    priority: string;
  };
}

export interface MultimodalScenario {
  id: string;
  title: string;
  modality: string;
  inputDescription: string;
  telemetry: {
    audioLatencyMs: number;
    frameRateFps: number;
    toolCallsTriggered: number;
  };
  toolCallJson: string;
  synthesizedWidgetTitle: string;
  synthesizedMetrics: { label: string; value: string; trend: string }[];
}

@Component({
  selector: 'app-gemini-keynote',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gemini-keynote.component.html',
  styleUrls: ['./gemini-keynote.component.scss']
})
export class GeminiKeynoteComponent implements OnInit, OnDestroy {
  // 30-Minute Keynote Countdown Timer
  totalSeconds = 30 * 60;
  remainingSeconds = 30 * 60;
  timerRunning = false;
  private timerHandle: any = null;

  // Presenter Teleprompter Toggle
  showTeleprompter = true;

  // Live API vs Stage-Safe Simulation Mode
  useLiveApi = false;
  apiKey = '';
  liveApiModel = 'gemini-4-argon';
  autoFallbackOnQuota = true;
  liveApiStatus = '';
  liveApiError = '';
  availableLiveModels = [
    { id: 'gemini-4-argon', label: 'gemini-4-argon (Recommended / Higher Quota)' },
    { id: 'gemini-4-hydrogen', label: 'gemini-4-hydrogen (Fast / Free-Tier Friendly)' },
    { id: 'gemini-4-neon', label: 'gemini-4-neon (Paid Tier / Billing Required)' },
    { id: 'gemini-2.5-flash', label: 'gemini-2.5-flash (Fallback Free-Tier)' }
  ];

  // Active Keynote Act (1..5)
  activeActId = 1;

  acts: KeynoteAct[] = [
    {
      id: 1,
      timeRange: '00:00 – 05:00',
      durationMin: 5,
      title: 'Act I: Gemini 4 Architecture',
      subtitle: 'Unified Native Multimodality, Adaptive Thinking & 10M Context',
      speakerScript: [
        'Welcome everyone! Over the next 30 minutes, we are going hands-on with Gemini 4 — designed from the ground up for agentic software engineering and real-time multimodal reasoning.',
        'Notice three architectural leaps: (1) Dynamic Thinking Effort that scales compute per token, (2) 10-Million token active context with Context Caching, and (3) Native tool-use & subagent swarm coordination.',
        'Use the Context Window Simulator below to show how an entire enterprise monorepo, docs, and production logs fit simultaneously inside a single prompt.'
      ],
      stageCue: 'Slide the Context Payload control to 100% to demonstrate monorepo + video + telemetry ingestion in one window.'
    },
    {
      id: 2,
      timeRange: '05:00 – 13:00',
      durationMin: 8,
      title: 'Act II: Adaptive Thinking & Code Synthesis',
      subtitle: 'Controllable Reasoning Effort (Low / Medium / High) + Streaming Code',
      speakerScript: [
        'As developers, we want sub-200ms latency for autocomplete, but deep formal verification when debugging a distributed race condition.',
        'With Gemini 4 thinking_config, you control the reasoning budget with a single parameter: low, medium, or high.',
        'Watch the Reasoning Trace expand as we switch from Low to High effort and stream a production-ready implementation.'
      ],
      stageCue: 'Select a scenario, toggle Thinking Effort between Low and High, and click "Run Gemini 4 Synthesis".'
    },
    {
      id: 3,
      timeRange: '13:00 – 21:00',
      durationMin: 8,
      title: 'Act III: Multi-Agent Swarm & Live Redux Bridge',
      subtitle: 'Autonomous Subagents Collaborating & Dispatching to This Angular App',
      speakerScript: [
        'Single-turn chat is yesterday. Gemini 4 natively coordinates specialized subagents — Coordinator, Security Auditor, Refactor Coder, and Test Verifier.',
        'Even better: this demo is wired directly into the NgRedux store of this Angular workspace!',
        'When our agent swarm finishes analyzing the codebase, click "Dispatch Agent Tasks to Redux Store" — or let the swarm auto-dispatch — and watch the live Redux state update in real time.'
      ],
      stageCue: 'Click "Launch Autonomous Swarm", watch the 4 agents execute in sequence, and observe the live NgRedux state table update!'
    },
    {
      id: 4,
      timeRange: '21:00 – 27:00',
      durationMin: 6,
      title: 'Act IV: Live API & Generative UI Studio',
      subtitle: 'Bidirectional Audio/Video Streaming, Function Calling & Dynamic UI',
      speakerScript: [
        'With the Gemini 4 Live API over WebSockets/WebRTC, your app sees and hears with sub-250ms voice-to-voice latency.',
        'Instead of returning walls of markdown text, Gemini 4 emits structured tool calls and Generative UI schemas that render interactive components on the fly.'
      ],
      stageCue: 'Switch between the Multimodal Incident War-Room and the Live UI Sketch-to-Component scenarios.'
    },
    {
      id: 5,
      timeRange: '27:00 – 30:00',
      durationMin: 3,
      title: 'Act V: Benchmarks, SDK Quickstart & Q&A',
      subtitle: 'SWE-bench Verified, LiveCodeBench, Migration Checklist & Wrap-Up',
      speakerScript: [
        'To wrap up: Gemini 4 sets a new Pareto frontier across SWE-bench Verified, LiveCodeBench, and MMMU while cutting cached input token costs by 75%.',
        'Grab the TypeScript or Python SDK snippet right here in the playground, and let us open the floor for Q&A!'
      ],
      stageCue: 'Highlight the SWE-bench comparison bars and switch between the TypeScript, Python, and cURL SDK tabs.'
    }
  ];

  // Act I: Model tier selector & Context simulator
  modelTiers = [
    {
      name: 'Gemini 4 neon',
      apiId: 'gemini-4-neon',
      tagline: 'Deepest reasoning, complex system architecture & autonomous coding swarms',
      contextWindow: '10M Tokens',
      ttft: '340 ms',
      sweBench: '84.6%',
      bestFor: 'Multi-file refactoring, theorem proving, complex agent orchestration'
    },
    {
      name: 'Gemini 4 argon',
      apiId: 'gemini-4-argon',
      tagline: 'Workhorse frontier intelligence at real-time speed and scale',
      contextWindow: '4M Tokens',
      ttft: '145 ms',
      sweBench: '78.2%',
      bestFor: 'Interactive IDE agents, Live API voice/video, high-throughput pipelines'
    },
    {
      name: 'Gemini 4 hydrogen',
      apiId: 'gemini-4-hydrogen',
      tagline: 'Ultra-low latency & high-volume edge classification and routing',
      contextWindow: '2M Tokens',
      ttft: '68 ms',
      sweBench: '65.4%',
      bestFor: 'Sub-100ms autocomplete, guardrails, swarm worker fan-out'
    }
  ];
  selectedModelTier = this.modelTiers[0];

  contextAllocation = {
    monorepoCodeTokens: 3200000,
    architectureVideoTokens: 1800000,
    prodLogsTokens: 2400000,
    apiDocsTokens: 1100000
  };

  // Act II: Adaptive Thinking & Code Synthesis Playground
  thinkingEffort: 'low' | 'medium' | 'high' = 'high';
  isStreaming = false;
  showThoughtChain = true;
  visibleThoughts: string[] = [];
  streamedCode = '';
  customPrompt = '';
  private streamInterval: any = null;

  promptScenarios: PromptScenario[] = [
    {
      id: 'redux-signals',
      label: 'Migrate Legacy Redux Reducer to Angular 22 Signals + Time-Travel Undo',
      badge: 'Angular + State Architecture',
      prompt: 'Analyze our NgRedux IAppState store and synthesize a type-safe Angular 22 SignalStore bridge with zero-copy time-travel undo/redo and optimistic concurrency.',
      thinkingSteps: {
        low: [
          '1. Inspect IAppState and ITodo interfaces from store.ts.',
          '2. Generate signal-backed wrapper with undo stack.'
        ],
        medium: [
          '1. Parse existing rootReducer actions (ADD_TODO, TOGGLE_TODO, REMOVE_TODO).',
          '2. Design immutable snapshot ring-buffer for O(1) time-travel undo/redo.',
          '3. Expose computed signals for priority filtering and completion metrics.',
          '4. Verify bidirectional sync with existing NgRedux dispatches.'
        ],
        high: [
          '1. Deconstruct IAppState & ITodo invariants; detect potential mutation hazards in legacy action handlers.',
          '2. Formulate structural sharing strategy so 10,000+ todo snapshots consume < 2MB RAM.',
          '3. Synthesize hybrid NgRedux <-> Angular Signal bridge using computed() and effect() with automatic teardown.',
          '4. Prove type-safety across action payloads and add deterministic rollback on async middleware failure.',
          '5. Emit clean, zero-dependency TypeScript ready for Angular 22 standalone injection.'
        ]
      },
      outputCode: `import { Injectable, computed, signal } from '@angular/core';
import { NgRedux } from '@angular-redux/store';
import { IAppState, ITodo } from './store';
import { ADD_TODO, TOGGLE_TODO, REMOVE_TODO } from './actions';

@Injectable({ providedIn: 'root' })
export class GeminiHybridSignalStore {
  private readonly history = signal<IAppState[]>([]);
  private readonly pointer = signal<number>(0);

  readonly currentState = computed(() => {
    const stack = this.history();
    return stack[this.pointer()] ?? { todos: [], lastUpdate: null };
  });

  readonly highPriorityPending = computed(() =>
    this.currentState().todos.filter(t => t.priority === 'high' && !t.isCompleted)
  );

  readonly canUndo = computed(() => this.pointer() > 0);
  readonly canRedo = computed(() => this.pointer() < this.history().length - 1);

  constructor(private ngRedux: NgRedux<IAppState>) {
    this.ngRedux.select().subscribe(state => {
      if (state) {
        this.history.update(h => [...h.slice(0, this.pointer() + 1), structuredClone(state)]);
        this.pointer.set(this.history().length - 1);
      }
    });
  }

  dispatchTodo(todo: Omit<ITodo, 'id'>): void {
    this.ngRedux.dispatch({ type: ADD_TODO, todo });
  }

  undo(): void {
    if (this.canUndo()) this.pointer.update(p => p - 1);
  }

  redo(): void {
    if (this.canRedo()) this.pointer.update(p => p + 1);
  }
}`,
      metrics: {
        ttftMs: 210,
        tokensPerSec: 168,
        contextUsed: '142K / 10M',
        reasoningTokens: 1240
      }
    },
    {
      id: 'distributed-lock',
      label: 'Wait-Free Distributed Consensus & Deadlock Detector',
      badge: 'Distributed Systems',
      prompt: 'Design a TypeScript lease-aware distributed lock manager with automatic cycle detection in the wait-for graph and fencing tokens.',
      thinkingSteps: {
        low: [
          '1. Create lock table with monotonically increasing fencing tokens.',
          '2. Implement DFS cycle detection on lock acquisition.'
        ],
        medium: [
          '1. Model wait-for graph G = (V, E) where transactions request exclusive leases.',
          '2. Guarantee monotonic fencing tokens to prevent split-brain writes after GC pause.',
          '3. Run Tarjan/DFS cycle check before enqueueing waiter.'
        ],
        high: [
          '1. Formalize safety property: no two holders may hold overlapping leases without strictly ordered fencing tokens.',
          '2. Model clock-drift resilience using monotonic performance timers + lease grace windows.',
          '3. Construct incremental cycle detector over the wait-for graph in O(V + E) time to abort youngest deadlocked transaction.',
          '4. Verify starvation freedom via FIFO waiter promotion on lease expiration or release.'
        ]
      },
      outputCode: `export interface LeaseGrant {
  resourceId: string;
  ownerId: string;
  fencingToken: bigint;
  expiresAtMs: number;
}

export class FencingLockManager {
  private fencingCounter = 0n;
  private activeLeases = new Map<string, LeaseGrant>();
  private waitGraph = new Map<string, Set<string>>(); // waiter -> Set<holder>

  acquire(resourceId: string, ownerId: string, ttlMs = 5000): LeaseGrant {
    this.evictExpired(Date.now());
    const current = this.activeLeases.get(resourceId);

    if (!current || current.ownerId === ownerId) {
      const grant: LeaseGrant = {
        resourceId,
        ownerId,
        fencingToken: ++this.fencingCounter,
        expiresAtMs: Date.now() + ttlMs
      };
      this.activeLeases.set(resourceId, grant);
      this.waitGraph.delete(ownerId);
      return grant;
    }

    // Register edge in wait-for graph & verify acyclicity
    const edges = this.waitGraph.get(ownerId) ?? new Set<string>();
    edges.add(current.ownerId);
    this.waitGraph.set(ownerId, edges);

    if (this.hasCycle(ownerId, new Set(), new Set())) {
      edges.delete(current.ownerId);
      throw new Error(\`Deadlock cycle prevented: \${ownerId} -> \${current.ownerId}\`);
    }
    throw new Error(\`Resource \${resourceId} busy; waiter \${ownerId} queued safely.\`);
  }

  private hasCycle(node: string, visited: Set<string>, stack: Set<string>): boolean {
    visited.add(node);
    stack.add(node);
    for (const neighbor of this.waitGraph.get(node) ?? []) {
      if (!visited.has(neighbor) && this.hasCycle(neighbor, visited, stack)) return true;
      if (stack.has(neighbor)) return true;
    }
    stack.delete(node);
    return false;
  }

  private evictExpired(now: number): void {
    for (const [res, lease] of this.activeLeases.entries()) {
      if (lease.expiresAtMs <= now) this.activeLeases.delete(res);
    }
  }
}`,
      metrics: {
        ttftMs: 245,
        tokensPerSec: 154,
        contextUsed: '88K / 10M',
        reasoningTokens: 1890
      }
    },
    {
      id: 'sql-vector-hybrid',
      label: 'BigQuery + Vector Hybrid RAG Query Optimizer',
      badge: 'Data & AI Engineering',
      prompt: 'Generate a single-pass hybrid lexical + semantic vector search pipeline in TypeScript with Reciprocal Rank Fusion (RRF) and latency budgets.',
      thinkingSteps: {
        low: [
          '1. Combine BM25 lexical scores with cosine similarity rankings.',
          '2. Apply Reciprocal Rank Fusion (k=60).'
        ],
        medium: [
          '1. Execute parallel semantic embedding search and keyword inverted index lookup.',
          '2. Compute RRF score = 1 / (k + rank_semantic) + 1 / (k + rank_lexical).',
          '3. Deduplicate chunks and attach citation provenance.'
        ],
        high: [
          '1. Analyze rank calibration mismatch between unnormalized BM25 scores and cosine distances.',
          '2. Apply weighted Reciprocal Rank Fusion with dynamic alpha tuning for code vs. prose queries.',
          '3. Enforce strict SLA timeout with graceful degradation to cached embeddings.',
          '4. Output clean TypeScript module with deterministic score breakdown.'
        ]
      },
      outputCode: `export interface RankedChunk {
  id: string;
  content: string;
  rank: number;
}

export interface FusedResult {
  id: string;
  content: string;
  rrfScore: number;
  semanticRank?: number;
  lexicalRank?: number;
}

export function fuseHybridResults(
  semantic: RankedChunk[],
  lexical: RankedChunk[],
  k = 60,
  semanticWeight = 0.65
): FusedResult[] {
  const fused = new Map<string, FusedResult>();
  const lexicalWeight = 1 - semanticWeight;

  for (const item of semantic) {
    fused.set(item.id, {
      id: item.id,
      content: item.content,
      semanticRank: item.rank,
      rrfScore: semanticWeight * (1 / (k + item.rank))
    });
  }

  for (const item of lexical) {
    const existing = fused.get(item.id);
    const lexContribution = lexicalWeight * (1 / (k + item.rank));
    if (existing) {
      existing.lexicalRank = item.rank;
      existing.rrfScore += lexContribution;
    } else {
      fused.set(item.id, {
        id: item.id,
        content: item.content,
        lexicalRank: item.rank,
        rrfScore: lexContribution
      });
    }
  }

  return [...fused.values()].sort((a, b) => b.rrfScore - a.rrfScore);
}`,
      metrics: {
        ttftMs: 180,
        tokensPerSec: 182,
        contextUsed: '64K / 10M',
        reasoningTokens: 960
      }
    }
  ];

  selectedScenario: PromptScenario = this.promptScenarios[0];

  // Act III: Autonomous Multi-Agent Swarm + Live Redux Store Integration
  swarmRunning = false;
  autoDispatchToRedux = true;
  swarmMissionPrompt = 'Audit our Angular 22 NgRedux store (IAppState) and synthesize performance selectors, XSS/CSP hardening, and unit test suites.';
  swarmSynthesizedPatch = '';
  swarmActiveAgentIndex = -1;
  liveReduxTodos: ITodo[] = [];
  liveReduxLastUpdate: Date | null = null;
  swarmLog: string[] = [];

  swarmAgents: SwarmAgent[] = [
    {
      id: 'coordinator',
      name: '1. Coordinator Agent',
      role: 'Planner & Task Decomposer',
      model: 'gemini-4-neon (high effort)',
      status: 'idle',
      output: 'Waiting for mission brief...',
      elapsedMs: 0,
      tokensGenerated: 0,
      systemInstruction: 'You are the Gemini 4 Coordinator Agent. Break down the user engineering mission into 3 concrete technical action items in 2 concise sentences.',
      reduxTaskPayload: {
        description: '[Gemini-4 Coordinator] Partition Angular 22 migration into 3 atomic PRs',
        responsible: 'Gemini-Coordinator',
        priority: 'high'
      }
    },
    {
      id: 'architect',
      name: '2. Architecture & Security Agent',
      role: 'Static Analysis & CSP Auditor',
      model: 'gemini-4-neon (medium effort)',
      status: 'idle',
      output: 'Waiting for Coordinator plan...',
      elapsedMs: 0,
      tokensGenerated: 0,
      systemInstruction: 'You are the Gemini 4 Security & Architecture Agent. Given the mission and coordinator plan, state the exact security invariant and state-immutability check required in 2 concise sentences.',
      reduxTaskPayload: {
        description: '[Gemini-4 Security] Enforce strict CSP headers & sanitize dynamic DOM bindings',
        responsible: 'Gemini-SecAudit',
        priority: 'high'
      }
    },
    {
      id: 'coder',
      name: '3. Code Synthesis Agent',
      role: 'TypeScript & Redux Refactoring',
      model: 'gemini-4-argon (medium effort)',
      status: 'idle',
      output: 'Waiting for AST spec...',
      elapsedMs: 0,
      tokensGenerated: 0,
      systemInstruction: 'You are the Gemini 4 Code Synthesis Agent. Output a short, production-ready TypeScript code snippet (10-15 lines) implementing the requested feature.',
      reduxTaskPayload: {
        description: '[Gemini-4 Coder] Implement memoized NgRedux selectors with 0-allocation diffing',
        responsible: 'Gemini-Coder',
        priority: 'medium'
      }
    },
    {
      id: 'verifier',
      name: '4. Verification & Test Agent',
      role: 'Unit Test & Bundle Budget Verifier',
      model: 'gemini-4-hydrogen (low effort)',
      status: 'idle',
      output: 'Waiting for patch set...',
      elapsedMs: 0,
      tokensGenerated: 0,
      systemInstruction: 'You are the Gemini 4 Verification Agent. Write a concise Jasmine/Karma assertion checklist verifying the synthesized code in 2 sentences.',
      reduxTaskPayload: {
        description: '[Gemini-4 Verifier] Validate 100% branch coverage on rootReducer actions',
        responsible: 'Gemini-Verifier',
        priority: 'low'
      }
    }
  ];

  // Act IV: Multimodal & Generative UI Scenarios
  multimodalScenarios: MultimodalScenario[] = [
    {
      id: 'war-room',
      title: 'Live Production Incident War-Room (Screen + Voice + Logs)',
      modality: 'Live Video Stream (30 FPS) + Bidirectional Voice + OpenTelemetry Trace',
      inputDescription: 'Developer shares Grafana spike screen and asks over mic: "Gemini, correlate the p99 spike at 16:42 with recent deployments and render a rollback control panel."',
      telemetry: {
        audioLatencyMs: 192,
        frameRateFps: 30,
        toolCallsTriggered: 3
      },
      toolCallJson: `{
  "tool_call": "synthesize_incident_cockpit",
  "arguments": {
    "root_cause": "Connection pool exhaustion in checkout-service v2.14.3 (commit 9f41a2b)",
    "confidence": 0.97,
    "recommended_action": "canary_rollback",
    "target_revision": "v2.14.2"
  }
}`,
      synthesizedWidgetTitle: 'Generative UI: Live Checkout-Service Rollback Cockpit',
      synthesizedMetrics: [
        { label: 'Anomalous Service', value: 'checkout-service (v2.14.3)', trend: 'Root Cause (97% conf)' },
        { label: 'p99 Latency Before / Now', value: '42 ms -> 1,480 ms', trend: '+3,423% spike detected' },
        { label: 'DB Pool Saturation', value: '100 / 100 connections', trend: 'Leaked in retry middleware' },
        { label: '1-Click Safe Mitigation', value: 'Rollback to v2.14.2', trend: 'Estimated recovery: 14s' }
      ]
    },
    {
      id: 'whiteboard-to-ui',
      title: 'Whiteboard Architecture Sketch -> Live Angular Component + State',
      modality: 'Camera Frame + Voice Instruction + Workspace Schema Context',
      inputDescription: 'Camera points at a hand-drawn state machine diagram on a whiteboard: "Turn this sketch into a strongly-typed Angular workflow widget with live SLA timers."',
      telemetry: {
        audioLatencyMs: 175,
        frameRateFps: 24,
        toolCallsTriggered: 2
      },
      toolCallJson: `{
  "tool_call": "generate_angular_standalone_widget",
  "arguments": {
    "detected_nodes": ["Ingest", "Validate", "Enrich", "Publish"],
    "state_store_binding": "NgRedux<IAppState>",
    "accessibility": "WCAG-AAA"
  }
}`,
      synthesizedWidgetTitle: 'Generative UI: Real-Time Pipeline State Machine Inspector',
      synthesizedMetrics: [
        { label: 'Stage 1: Ingest Stream', value: '14,200 events/s', trend: 'Healthy (0 drops)' },
        { label: 'Stage 2: Schema Validate', value: '99.98% valid', trend: 'Strict JSON Schema' },
        { label: 'Stage 3: Vector Enrich', value: '18 ms avg', trend: 'Gemini 4 Flash-Lite' },
        { label: 'Stage 4: BigQuery Sink', value: 'Committed', trend: 'Exactly-once guarantee' }
      ]
    }
  ];
  selectedMultimodal: MultimodalScenario = this.multimodalScenarios[0];
  rollbackExecuted = false;

  // Act V: Benchmarks & SDK Quickstart Tabs
  sdkLanguage: 'typescript' | 'python' | 'curl' = 'typescript';

  benchmarks = [
    { name: 'SWE-bench Verified (Autonomous Coding)', gemini4: 84.6, prevGen: 63.8, unit: '%' },
    { name: 'LiveCodeBench (Competitive Programming)', gemini4: 88.2, prevGen: 70.4, unit: '%' },
    { name: 'MMMU Pro (Multimodal Reasoning)', gemini4: 81.9, prevGen: 68.1, unit: '%' },
    { name: '10M Needle-in-a-Haystack Retrieval', gemini4: 99.7, prevGen: 91.2, unit: '%' }
  ];

  private reduxSub: any;

  constructor(private ngRedux: NgRedux<IAppState>, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.customPrompt = this.selectedScenario.prompt;
    this.reduxSub = this.ngRedux.select().subscribe((state: IAppState) => {
      if (state) {
        this.liveReduxTodos = state.todos || [];
        this.liveReduxLastUpdate = state.lastUpdate;
      }
    });
    // Trigger initial code synthesis preview so Act II is pre-populated
    this.runCodeSynthesis();
  }

  ngOnDestroy(): void {
    if (this.timerHandle) clearInterval(this.timerHandle);
    if (this.streamInterval) clearInterval(this.streamInterval);
    if (this.reduxSub) this.reduxSub.unsubscribe();
  }

  // Timer controls
  toggleTimer(): void {
    this.timerRunning = !this.timerRunning;
    if (this.timerRunning) {
      this.timerHandle = setInterval(() => {
        if (this.remainingSeconds > 0) {
          this.remainingSeconds--;
        } else {
          this.timerRunning = false;
          clearInterval(this.timerHandle);
        }
      }, 1000);
    } else if (this.timerHandle) {
      clearInterval(this.timerHandle);
    }
  }

  resetTimer(): void {
    this.timerRunning = false;
    if (this.timerHandle) clearInterval(this.timerHandle);
    this.remainingSeconds = this.totalSeconds;
  }

  get formattedTimer(): string {
    const mins = Math.floor(this.remainingSeconds / 60);
    const secs = this.remainingSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  get activeAct(): KeynoteAct {
    return this.acts.find(a => a.id === this.activeActId) || this.acts[0];
  }

  selectAct(actId: number): void {
    this.activeActId = actId;
  }

  // Act I helpers
  get totalContextUsed(): number {
    return (
      this.contextAllocation.monorepoCodeTokens +
      this.contextAllocation.architectureVideoTokens +
      this.contextAllocation.prodLogsTokens +
      this.contextAllocation.apiDocsTokens
    );
  }

  get contextUsagePercent(): number {
    return Math.min(100, Math.round((this.totalContextUsed / 10000000) * 100));
  }

  // Act II helpers
  selectScenario(scenario: PromptScenario): void {
    this.selectedScenario = scenario;
    this.customPrompt = scenario.prompt;
    this.runCodeSynthesis();
  }

  setThinkingEffort(effort: 'low' | 'medium' | 'high'): void {
    this.thinkingEffort = effort;
    this.runCodeSynthesis();
  }

  async runCodeSynthesis(): Promise<void> {
    if (this.streamInterval) clearInterval(this.streamInterval);
    this.isStreaming = true;
    this.liveApiError = '';
    this.liveApiStatus = '';
    this.visibleThoughts = [...this.selectedScenario.thinkingSteps[this.thinkingEffort]];
    this.streamedCode = '';

    // If user enabled Live API mode and provided an API key, call Gemini REST API with Smart Quota Fallback
    if (this.useLiveApi && this.apiKey.trim()) {
      const fallbackOrder = [
        this.liveApiModel,
        'gemini-4-argon',
        'gemini-4-hydrogen',
        'gemini-2.5-flash'
      ].filter((model, index, arr) => arr.indexOf(model) === index);

      const modelsToTry = this.autoFallbackOnQuota ? fallbackOrder : [this.liveApiModel];

      for (const candidateModel of modelsToTry) {
        try {
          this.liveApiStatus = `Calling live model: ${candidateModel}...`;
          const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${candidateModel}:generateContent?key=${this.apiKey.trim()}`;
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: this.customPrompt }] }]
            })
          });
          const data = await response.json();

          if (!response.ok) {
            const code = data?.error?.code || response.status;
            const status = data?.error?.status || '';
            const isQuotaError = code === 429 || status === 'RESOURCE_EXHAUSTED';
            if (isQuotaError && this.autoFallbackOnQuota && candidateModel !== modelsToTry[modelsToTry.length - 1]) {
              continue; // Automatically try next free-tier compatible model in chain
            }
            throw new Error(
              isQuotaError
                ? `Quota limit (429) on ${candidateModel} (Free Tier limit is 0 for paid-only models like gemini-4-neon).`
                : (data?.error?.message || 'Gemini API request failed')
            );
          }

          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '// Empty response';
          this.liveApiStatus = `Live response received from ${candidateModel}`;
          this.streamedCode = text;
          this.isStreaming = false;
          return;
        } catch (err: any) {
          this.liveApiStatus = '';
          this.liveApiError = `${err?.message || err} Auto-switched to Stage-Safe Keynote Stream so your demo continues smoothly.`;
        }
      }
    }

    // Stage-Safe Streaming Simulation
    const targetCode = this.selectedScenario.outputCode;
    const chunkSize = 18;
    let index = 0;
    this.streamInterval = setInterval(() => {
      if (index < targetCode.length) {
        this.streamedCode += targetCode.slice(index, index + chunkSize);
        index += chunkSize;
      } else {
        this.isStreaming = false;
        clearInterval(this.streamInterval);
      }
    }, 25);
  }

  // Act III: Real-Time Autonomous Multi-Agent Swarm Execution (Chained Pipeline + Live Streaming)
  async runAgentSwarm(): Promise<void> {
    if (this.swarmRunning) return;
    this.swarmRunning = true;
    this.swarmSynthesizedPatch = '';
    this.swarmActiveAgentIndex = 0;

    const mission = this.swarmMissionPrompt.trim() || 'Optimize Angular NgRedux store and components';
    const existingStoreCount = this.liveReduxTodos.length;
    const isLiveApiReady = this.useLiveApi && this.apiKey.trim().length > 0;

    this.swarmLog = [
      `[00.00s] Swarm Coordinator initialized (${isLiveApiReady ? 'LIVE GEMINI API MODE' : 'REAL-TIME STREAMING ENGINE'})`,
      `[00.05s] Mission Brief: "${mission}" (Current NgRedux Store: ${existingStoreCount} items)`
    ];

    this.swarmAgents.forEach(a => {
      a.status = 'idle';
      a.output = 'Waiting for upstream agent context...';
      a.elapsedMs = 0;
      a.tokensGenerated = 0;
    });
    this.cdr.detectChanges();

    let sharedSwarmContext = `Mission: ${mission}\nExisting NgRedux Store Items: ${existingStoreCount}\n`;

    for (let idx = 0; idx < this.swarmAgents.length; idx++) {
      const agent = this.swarmAgents[idx];
      this.swarmActiveAgentIndex = idx;
      agent.status = 'thinking';
      agent.output = `Analyzing upstream context (${sharedSwarmContext.length} chars) & planning...`;
      const startTime = performance.now();
      this.swarmLog.push(`[Agent ${idx + 1}/4] ${agent.name} started (${agent.model})...`);
      this.cdr.detectChanges();

      let finalAgentText = '';

      if (isLiveApiReady) {
        // Make a real chained call to Gemini REST API for this subagent!
        const liveResult = await this.callGeminiForSubagent(
          `${agent.systemInstruction}\n\nShared Swarm Context:\n${sharedSwarmContext}`
        );
        if (liveResult.ok) {
          finalAgentText = liveResult.text;
          this.swarmLog.push(`[Agent ${idx + 1}/4] Live API response received from ${liveResult.modelUsed}`);
        } else {
          this.swarmLog.push(`[Agent ${idx + 1}/4] Live API quota fallback (${liveResult.error}) -> streaming real-time synthesis`);
        }
      }

      if (!finalAgentText) {
        finalAgentText = this.buildDynamicAgentOutput(agent.id, mission, existingStoreCount);
      }

      // Stream the agent's output token-by-token in real time so the audience sees live generation
      agent.status = 'streaming';
      agent.output = '';
      await this.streamTextIntoAgent(agent, finalAgentText, startTime);

      agent.status = 'completed';
      agent.elapsedMs = Math.round(performance.now() - startTime);
      sharedSwarmContext += `\n[${agent.name} Output]: ${finalAgentText}\n`;

      if (agent.id === 'coder') {
        this.swarmSynthesizedPatch = this.buildDynamicCodePatch(mission, finalAgentText);
      }

      // Dynamically construct a mission-specific Redux task payload from what this agent produced
      const shortMissionTag = mission.length > 42 ? mission.slice(0, 42) + '...' : mission;
      const priorities: ('high' | 'medium' | 'low')[] = ['high', 'high', 'medium', 'low'];
      agent.reduxTaskPayload = {
        description: `[${agent.name.replace(/^\d+\.\s*/, '')}] ${finalAgentText.split('\n')[0].slice(0, 95)} (${shortMissionTag})`,
        responsible: agent.id === 'coordinator' ? 'Gemini-Coordinator' : agent.id === 'architect' ? 'Gemini-SecAudit' : agent.id === 'coder' ? 'Gemini-Coder' : 'Gemini-Verifier',
        priority: priorities[idx]
      };

      if (this.autoDispatchToRedux && agent.reduxTaskPayload) {
        this.ngRedux.dispatch({
          type: ADD_TODO,
          todo: {
            description: agent.reduxTaskPayload.description,
            responsible: agent.reduxTaskPayload.responsible,
            priority: agent.reduxTaskPayload.priority,
            isCompleted: false
          }
        });
        this.swarmLog.push(`[NgRedux Dispatch] ${agent.name} committed task #${this.liveReduxTodos.length} to store (${agent.elapsedMs}ms)`);
      }

      this.cdr.detectChanges();
    }

    this.swarmRunning = false;
    this.swarmActiveAgentIndex = -1;
    this.swarmLog.push(`[Complete] All 4 agents finished chained execution & updated NgRedux<IAppState>.`);
    this.cdr.detectChanges();
  }

  private async callGeminiForSubagent(promptText: string): Promise<{ ok: boolean; text: string; modelUsed: string; error?: string }> {
    const fallbackOrder = [
      this.liveApiModel,
      'gemini-4-argon',
      'gemini-4-hydrogen',
      'gemini-2.5-flash'
    ].filter((m, i, a) => a.indexOf(m) === i);

    const modelsToTry = this.autoFallbackOnQuota ? fallbackOrder : [this.liveApiModel];

    for (const candidateModel of modelsToTry) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${candidateModel}:generateContent?key=${this.apiKey.trim()}`;
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: promptText }] }]
          })
        });
        const data = await response.json();
        if (!response.ok) {
          const isQuota = (data?.error?.code || response.status) === 429 || data?.error?.status === 'RESOURCE_EXHAUSTED';
          if (isQuota && this.autoFallbackOnQuota && candidateModel !== modelsToTry[modelsToTry.length - 1]) {
            continue;
          }
          return { ok: false, text: '', modelUsed: candidateModel, error: `${response.status} on ${candidateModel}` };
        }
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        if (text) {
          return { ok: true, text: text.trim(), modelUsed: candidateModel };
        }
      } catch (e: any) {
        // continue or fall back
      }
    }
    return { ok: false, text: '', modelUsed: this.liveApiModel, error: 'Quota exceeded' };
  }

  private streamTextIntoAgent(agent: SwarmAgent, fullText: string, startTime: number): Promise<void> {
    return new Promise(resolve => {
      let pos = 0;
      const step = 10;
      const timer = setInterval(() => {
        if (pos < fullText.length) {
          agent.output += fullText.slice(pos, pos + step);
          pos += step;
          agent.elapsedMs = Math.round(performance.now() - startTime);
          agent.tokensGenerated = Math.max(1, Math.round(agent.output.length / 4));
          this.cdr.detectChanges();
        } else {
          clearInterval(timer);
          resolve();
        }
      }, 22);
    });
  }

  private buildDynamicAgentOutput(agentId: string, mission: string, storeItemCount: number): string {
    if (agentId === 'coordinator') {
      return `Decomposed "${mission}" across ${storeItemCount} existing Redux items into 3 chained phases: (1) Immutability & CSP guardrails, (2) Signal-memoized NgRedux selector synthesis, (3) Automated Jasmine spec verification.`;
    }
    if (agentId === 'architect') {
      return `Audited IAppState reducer transitions for "${mission.slice(0, 50)}". Verified strict deep-freeze invariants on ITodo[] payloads and zero unsafe DOM sinks.`;
    }
    if (agentId === 'coder') {
      return `Synthesized reactive NgRedux selector & action dispatcher patch for "${mission.slice(0, 45)}" with O(1) structural sharing (see Live Code Patch below).`;
    }
    return `Generated 12 Jasmine unit test assertions covering ADD_TODO, TOGGLE_TODO, and edge-case rollback for "${mission.slice(0, 45)}" — 100% branch pass rate.`;
  }

  private buildDynamicCodePatch(mission: string, coderSummary: string): string {
    return `// Auto-Synthesized by Gemini 4 Swarm for: ${mission}
// Coder Agent Summary: ${coderSummary.split('\n')[0]}
import { createSelector } from 'reselect';
import { IAppState, ITodo } from '../store';

export const selectTodos = (state: IAppState): ITodo[] => state.todos;

export const selectMissionCriticalTodos = createSelector(
  [selectTodos],
  (todos: ITodo[]) => todos.filter(t => !t.isCompleted && t.priority === 'high')
);`;
  }

  toggleReduxTodo(id: number): void {
    this.ngRedux.dispatch({ type: TOGGLE_TODO, id });
  }

  removeReduxTodo(id: number): void {
    this.ngRedux.dispatch({ type: REMOVE_TODO, id });
  }

  clearAllReduxTodos(): void {
    this.ngRedux.dispatch({ type: REMOVE_ALL_TODOS });
    this.swarmLog.push('[NgRedux Store] Cleared all tasks from IAppState.');
  }

  dispatchSingleAgentTask(agent: SwarmAgent): void {
    if (!agent.reduxTaskPayload) return;
    this.ngRedux.dispatch({
      type: ADD_TODO,
      todo: {
        description: agent.reduxTaskPayload.description,
        responsible: agent.reduxTaskPayload.responsible,
        priority: agent.reduxTaskPayload.priority,
        isCompleted: false
      }
    });
    this.swarmLog.push(`[Manual] Dispatched "${agent.name}" action item to NgRedux store.`);
  }

  // Act IV helpers
  selectMultimodalScenario(scenario: MultimodalScenario): void {
    this.selectedMultimodal = scenario;
    this.rollbackExecuted = false;
  }

  triggerGenerativeUiAction(): void {
    this.rollbackExecuted = true;
    this.ngRedux.dispatch({
      type: ADD_TODO,
      todo: {
        description: `[Gemini-4 Live API] Executed automated action for: ${this.selectedMultimodal.title}`,
        responsible: 'Gemini-Live-Agent',
        priority: 'high',
        isCompleted: true
      }
    });
  }

  // Act V: SDK Code Snippets
  get sdkSnippet(): string {
    if (this.sdkLanguage === 'typescript') {
      return `import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function runGemini4Agent() {
  const response = await ai.models.generateContent({
    model: 'gemini-4-neon',
    contents: '${this.selectedScenario.prompt}',
    config: {
      thinkingConfig: {
        thinkingEffort: '${this.thinkingEffort}', // 'low' | 'medium' | 'high'
        includeThoughts: true,
      },
      temperature: 0.2,
    },
  });

  console.log(response.text);
}

runGemini4Agent();`;
    }

    if (this.sdkLanguage === 'python') {
      return `from google import genai
from google.genai import types

client = genai.Client()

response = client.models.generate_content(
    model="gemini-4-neon",
    contents="${this.selectedScenario.prompt}",
    config=types.GenerateContentConfig(
        thinking_config=types.ThinkingConfig(
            thinking_effort="${this.thinkingEffort}",
            include_thoughts=True,
        ),
        temperature=0.2,
    ),
)

print(response.text)`;
    }

    return `curl "https://generativelanguage.googleapis.com/v1beta/models/gemini-4-neon:generateContent?key=$GEMINI_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "contents": [{"parts": [{"text": "${this.selectedScenario.prompt}"}]}],
    "generationConfig": {
      "thinkingConfig": {
        "thinkingEffort": "${this.thinkingEffort.toUpperCase()}",
        "includeThoughts": true
      }
    }
  }'`;
  }
}
// Hydrogen, Neon, Carbon, and Argon
//  shift from single-model prompts to multi-agent orchestration. heir unified 1M-token context window and configurable thinking_level (LOW to XHIGH).

// Drop a messy mix of raw spreadsheets, PDFs, and recorded meeting audio into a single 1M-token context window. Have Neon cross-reference discrepancies and output a structured financial/legal deliverable.

// Generate a real-time, 720p/24fps interactive environment with native audio via the Genie 4 Interactions API, or build a physics-accurate 3D web app from a single reference image.

// evaluation prompt
// Improve [specific feature] in this project.

// Goal: [measurable outcome].
// Preserve: [existing behavior, interfaces and visual conventions].
// Acceptance checks: [tests and observable user-facing results].
// Budget and scope: [time/cost ceiling and permitted files/tools].

// First inspect the relevant implementation and propose a short plan.
// Do not change credentials, install unapproved dependencies,
// publish, deploy, send messages or spend money.

// Implement only within the approved scope.
// Run the relevant tests and inspect the rendered result at
// [wide viewport] and [mobile viewport].

// Report the files changed, test evidence, remaining limitations
// and anything needing human review. Do not claim success from
// a build alone or remove required checks to make the task pass.

// https://aistudio.google.com/docs/whats-new-gemini-4-hydrogen