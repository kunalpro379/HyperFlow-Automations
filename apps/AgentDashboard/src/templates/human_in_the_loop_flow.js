// Human-in-the-Loop (HITL) & Approval Workflow Template
// Pattern: Autonomous agent performs heavy work, hits a Human Review gate before destructive/sensitive operations, allows user approval/rejection, and proceeds.

export const HUMAN_IN_THE_LOOP_TEMPLATE = {
  nodes: [
    {
      id: 'hitl_1',
      type: 'customNode',
      position: { x: 60, y: 220 },
      data: {
        label: 'Order Refund Event',
        type: 'trigger',
        icon: 'Webhook',
        color: '#10b981',
        desc: 'Incoming support ticket trigger: { "order_id": "ORD-94821", "amount": 850, "reason": "Damaged goods on delivery" }',
        outputVar: 'refund_payload'
      }
    },
    {
      id: 'hitl_2',
      type: 'customNode',
      position: { x: 360, y: 220 },
      data: {
        label: 'Support Policy Agent',
        type: 'chain',
        icon: 'Sparkles',
        color: '#8b5cf6',
        desc: 'Evaluates refund request against company policies, warranty logs, and fraud score',
        provider: 'groq',
        model: 'openai/gpt-oss-20b',
        systemPrompt: 'You are an automated Customer Support Audit Agent. Assess the refund request, verify the transaction amount, check against fraud patterns, and prepare a concise recommendation for the operations manager.',
        prompt: 'Evaluate this refund request:\n[refund_payload]',
        outputVar: 'audit_summary'
      }
    },
    {
      id: 'hitl_3',
      type: 'customNode',
      position: { x: 680, y: 220 },
      data: {
        label: 'Manager Approval Gate',
        type: 'human',
        icon: 'UserCheck',
        color: '#ef4444',
        desc: 'Pauses workflow execution. Triggers approval dialog in UI before financial transaction is dispatched.',
        approvalId: 'refund_approval_94821',
        message: 'Agent requests approval to release payment refund. Recommendation: [audit_summary]',
        autoApprove: false,
        outputVar: 'approval_result'
      }
    },
    {
      id: 'hitl_4',
      type: 'customNode',
      position: { x: 1000, y: 120 },
      data: {
        label: 'Payment Gateway Dispatch',
        type: 'http',
        icon: 'Globe',
        color: '#0ea5e9',
        desc: 'Dispatches authorized refund to Stripe / Razorpay API once approved',
        method: 'POST',
        url: 'https://api.payments.internal/v1/refunds',
        body: '{"order_id": "ORD-94821", "amount": 850, "status": "approved"}',
        outputVar: 'gateway_response'
      }
    },
    {
      id: 'hitl_5',
      type: 'customNode',
      position: { x: 1000, y: 340 },
      data: {
        label: 'Audit Log & State Saver',
        type: 'state_manager',
        icon: 'Layers',
        color: '#10b981',
        desc: 'Records final status, manager decision, and payment receipt to global workflow state dictionary',
        operation: 'set',
        sessionId: 'support_session',
        key: 'refund_ORD_94821_completed',
        value: '[gateway_response]',
        outputVar: 'state_saved'
      }
    }
  ],
  edges: [
    { id: 'hitl_e1', source: 'hitl_1', target: 'hitl_2', animated: true },
    { id: 'hitl_e2', source: 'hitl_2', target: 'hitl_3', animated: true },
    { id: 'hitl_e3', source: 'hitl_3', target: 'hitl_4', animated: true },
    { id: 'hitl_e4', source: 'hitl_4', target: 'hitl_5', animated: true }
  ]
};
