// Consensus & Peer Review Loop Template
// Pattern: Primary Generator Agent produces a proposed output, Peer Reviewer Agent critiques and checks constraints, Evaluator-Optimizer loop ensures quality before finalizing.

export const CONSENSUS_PEER_REVIEW_TEMPLATE = {
  nodes: [
    {
      id: 'cpr_1',
      type: 'customNode',
      position: { x: 80, y: 220 },
      data: {
        label: 'Task Input Trigger',
        type: 'trigger',
        icon: 'Webhook',
        color: '#10b981',
        desc: 'Incoming task: { "prompt": "Write an enterprise rate-limiter in Python with Redis backend" }',
        outputVar: 'task_request'
      }
    },
    {
      id: 'cpr_2',
      type: 'customNode',
      position: { x: 380, y: 220 },
      data: {
        label: 'Peer Discussion & Consensus Loop',
        type: 'evaluator_optimizer',
        icon: 'RefreshCw',
        color: '#f59e0b',
        desc: 'Iterative Peer Review: Generator agent creates code draft, Peer Reviewer inspects test coverage & edge cases, loops until approved.',
        provider: 'groq',
        model: 'openai/gpt-oss-20b',
        topic: '[task_request]',
        criteria: 'Production ready, zero security flaws, complete exception handling, docstrings, and unit tests included.',
        maxIterations: 3,
        outputVar: 'consensus_vetted_output'
      }
    },
    {
      id: 'cpr_3',
      type: 'customNode',
      position: { x: 740, y: 220 },
      data: {
        label: 'Human Safety Sign-off',
        type: 'human',
        icon: 'UserCheck',
        color: '#ef4444',
        desc: 'Human-in-the-loop: verifies the peer-reviewed code and grants permission to deploy or commit.',
        approvalId: 'consensus_deploy_gate',
        message: 'Consensus achieved between agents. Review vetted solution before production commit.',
        autoApprove: false,
        outputVar: 'human_approval_state'
      }
    },
    {
      id: 'cpr_4',
      type: 'customNode',
      position: { x: 1080, y: 220 },
      data: {
        label: 'State Checkpoint & Audit',
        type: 'checkpoint',
        icon: 'Save',
        color: '#6366f1',
        desc: 'Persists peer review transcript, rubrics, and approval record to audit trail checkpoint store.',
        operation: 'save',
        checkpointId: 'peer_review_final_audit',
        outputVar: 'saved_audit_trail'
      }
    }
  ],
  edges: [
    { id: 'cpr_e1', source: 'cpr_1', target: 'cpr_2', animated: true },
    { id: 'cpr_e2', source: 'cpr_2', target: 'cpr_3', animated: true },
    { id: 'cpr_e3', source: 'cpr_3', target: 'cpr_4', animated: true }
  ]
};
