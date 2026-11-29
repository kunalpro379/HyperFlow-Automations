import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import * as Icons from 'lucide-react';
import { Loader2, CheckCircle2, XCircle, MonitorPlay } from 'lucide-react';

export default memo(({ data, isConnectable, selected }) => {
  const { runStatus, type } = data;
  const Icon = Icons[data.icon] || (type === 'browser_navigate' ? Icons.Globe : (type?.startsWith('browser_') ? Icons.MousePointerClick : Icons.HelpCircle));
  const isDisplay = type === 'display';

  const renderText = (text, highlight) => {
    if (!highlight || typeof text !== 'string') return text;
    const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === highlight.toLowerCase()
        ? <span key={i} style={{ background: 'var(--text-main)', color: 'var(--bg-color)', borderRadius: '2px' }}>{part}</span>
        : part
    );
  };

  // Determine kind for aura-flow styling
  let kind = 'code';
  if (type) {
    if (type.startsWith('logic_') || type.startsWith('flow_') || type === 'condition') {
      kind = 'logic';
    } else if ([
      'subagent', 'langgraph_tool', 'human', 'chain', 'structured_output', 'deep_agent',
      'managed_deep_agent', 'langgraph_router', 'prompt_chain', 'parallel_builder',
      'orchestrator_worker', 'evaluator_optimizer', 'langgraph_store', 'fault_tolerance',
      'reducer_overwrite', 'command_node', 'loop_controller', 'mermaid_visualizer',
      'state_manager', 'send_map', 'checkpoint', 'document', 'text_splitter',
      'embeddings', 'retriever', 'memory',
      'langchain_model', 'langchain_message', 'langchain_tool', 'langchain_stream',
      'langchain_middleware', 'multiagent_subagent', 'multiagent_handoff',
      'multiagent_skill', 'multiagent_router', 'multiagent_workflow', 'langchain_acp',
      'functional_api', 'graph_api_deep', 'observability', 'compat',
      'openwiki', 'openwiki_init', 'openwiki_update', 'openwiki_search', 'openwiki_read', 'openwiki_claims', 'openwiki_visualize',
      'provider_integration', 'provider_swap', 'provider_fallback', 'provider_vectorstore', 'provider_memory',
      'component_integration', 'component_rag_pipeline', 'component_chat', 'component_tool',
      'component_middleware', 'component_sandbox', 'component_checkpointer', 'component_store',
      'component_splitter', 'component_embedding', 'component_vectorstore', 'component_loader'
    ].includes(type) || type.startsWith('mda_') || type.startsWith('multiagent_') || type.startsWith('openwiki') || type.startsWith('provider_') || type.startsWith('component_')) {
      kind = 'agent';
    } else if (type === 'integration' || type === 'integration_node' || type === 'service_integration' || data.integration_name) {
      kind = 'integration';
    } else if (type === 'mcp_tool' || type === 'mcp_server' || type === 'mcp_node' || type === 'mcp' || type === 'langchain_mcp') {
      kind = 'mcp';
    } else if (type.startsWith('browser_') || type.startsWith('win_') || type.includes('automation')) {
      kind = 'automation';
    } else if (type === 'trigger') {
      kind = 'trigger';
    }
  }

  // Derive number and category text
  const numberStr = data.number || '00';
  let catText = kind.toUpperCase();
  if (kind === 'integration') {
    catText = data.integration_name ? `INTEGRATION / ${data.integration_name.toUpperCase()}` : 'INTEGRATION';
  } else if (kind === 'automation') {
    catText = (type && type.startsWith('win_')) ? 'WINDOWS' : 'BROWSER';
  } else if (kind === 'mcp') {
    catText = data.mcpServer ? `MCP / ${data.mcpServer.toUpperCase()}` : 'MCP SERVER';
  }

  // Display node remains somewhat custom but uses similar styles
  if (isDisplay) {
    const displayData = runStatus?.result;
    return (
      <div className={`workflow-node display ${selected ? 'selected' : ''}`}>
        <span className="node-number">{numberStr} / DISPLAY</span>
        <Handle id="in" type="target" position={Position.Left} isConnectable={isConnectable} />

        <div className="node-top">
          <div className="node-icon"><MonitorPlay size={15} /></div>
          <div>
            <div className="node-kind">Output</div>
            <div className="node-name">{renderText(data.label || 'Display', data._highlight)}</div>
          </div>
        </div>
        {displayData && (
          <div style={{ marginTop: '12px' }}>
            <div style={{ fontSize: '9px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '4px' }}>
              {displayData.title || 'Result'}
            </div>
            <div style={{
              background: 'var(--input-bg)', border: '1px solid var(--border-color)', borderRadius: '4px',
              padding: '6px', fontSize: '10px', fontFamily: "monospace", color: 'var(--text-main)',
              maxHeight: '100px', overflowY: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all', lineHeight: 1.4
            }}>
              {displayData.content || 'No output.'}
            </div>
          </div>
        )}
        <Handle id="out" type="source" position={Position.Right} isConnectable={isConnectable} />
      </div>
    );
  }

  let NodeIcon = Icon;
  if (kind === 'mcp') {
    if (data.mcpServer === 'excel') NodeIcon = Icons.FileSpreadsheet || Icons.Table || Icons.Server;
    else if (data.mcpServer === 'playwright') NodeIcon = Icons.Globe || Icons.Server;
    else if (data.mcpServer === 'sqlite') NodeIcon = Icons.Database || Icons.Server;
    else if (data.mcpServer === 'filesystem') NodeIcon = Icons.Folder || Icons.Server;
    else NodeIcon = Icons.Server;
  }

  return (
    <div className={`workflow-node ${kind} ${selected ? 'selected' : ''}`}>
      <span className="node-number">{numberStr} / {catText}</span>

      {kind !== 'trigger' && (
        <Handle id="in" type="target" position={Position.Left} isConnectable={isConnectable} />
      )}

      <div className="node-top">
        <div className="node-icon" style={kind === 'mcp' && data.mcpServer === 'excel' ? { background: 'rgba(16, 124, 65, 0.15)', color: '#107c41' } : {}}>
          <NodeIcon size={15} />
        </div>
        <div>
          <div className="node-kind">{kind === 'agent' ? 'AI agent' : kind === 'automation' ? 'Automation' : kind === 'mcp' ? 'Model Context Protocol' : kind}</div>
          <div className="node-name">{renderText(data.label || (kind === 'mcp' ? 'MCP Server' : 'Node'), data._highlight)}</div>
        </div>
      </div>

      {/* Description removed from canvas node as requested (kept in sidebar/properties panel) */}

      {type === 'browser_navigate' && data.url && (
        <div
          title={data.url}
          style={{
            marginTop: '6px',
            fontSize: '9.5px',
            fontFamily: 'monospace',
            color: '#3b82f6',
            background: 'rgba(59, 130, 246, 0.08)',
            padding: '2px 8px',
            borderRadius: '12px',
            border: '1px solid rgba(59, 130, 246, 0.2)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            maxWidth: '170px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            cursor: 'pointer'
          }}
        >
          <Icons.Globe size={10} style={{ flexShrink: 0 }} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {data.url.length > 28 ? `${data.url.substring(0, 25)}...` : data.url}
          </span>
        </div>
      )}

      {type === 'browser_automation' && data.prompt && (
        <div
          title={data.prompt}
          style={{
            marginTop: '6px',
            fontSize: '9.5px',
            fontFamily: 'monospace',
            color: 'var(--text-main)',
            background: 'var(--input-bg)',
            padding: '4px 8px',
            borderRadius: '4px',
            border: '1px solid var(--border-color)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            maxWidth: '170px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}
        >
          <Icons.Bot size={10} style={{ flexShrink: 0 }} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {data.prompt.length > 34 ? `${data.prompt.substring(0, 31)}...` : data.prompt}
          </span>
        </div>
      )}

      {kind === 'mcp' && (
        <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            fontSize: '9.5px',
            fontWeight: 600,
            color: data.mcpServer === 'excel' ? '#107c41' : 'var(--text-main)',
            background: data.mcpServer === 'excel' ? 'rgba(16, 124, 65, 0.12)' : 'var(--input-bg)',
            padding: '2px 6px',
            borderRadius: '4px',
            border: '1px solid var(--border-color)',
            width: 'fit-content'
          }}>
            <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: data.mcpServer === 'excel' ? '#107c41' : '#10b981' }}></span>
            {data.mcpServer ? (data.mcpServer === 'excel' ? 'Excel MCP' : data.mcpServer) : 'Excel MCP'}
          </div>
          <div style={{ fontSize: '9px', color: 'var(--text-muted)', fontFamily: 'monospace', display: 'flex', alignItems: 'center', gap: '4px' }}>
            {data.mcpTool && data.mcpTool !== 'all' && data.mcpTool !== 'agent_tool_provider'
              ? `Tool: ${data.mcpTool}`
              : <>
                <Icons.Zap size={10} />
                <span>LLM Tool Provider (All Tools)</span>
              </>}
          </div>
        </div>
      )}

      {kind === 'logic' ? (
        <>
          <Handle type="source" position={Position.Right} id="yes" className="handle-yes" isConnectable={isConnectable} />
          <span className="port-label yes">yes</span>
          <Handle type="source" position={Position.Right} id="no" className="handle-no" isConnectable={isConnectable} />
          <span className="port-label no">no</span>
        </>
      ) : type !== 'end' ? (
        <Handle id="out" type="source" position={Position.Right} isConnectable={isConnectable} />
      ) : null}

      {/* Running/Status Indicators overlay */}
      {runStatus?.status === 'running' && (
        <div style={{ position: 'absolute', top: -10, right: -10 }}>
          <Loader2 size={14} color="var(--text-main)" className="spin-anim" />
        </div>
      )}
      {runStatus?.status === 'success' && (
        <div style={{ position: 'absolute', top: -10, right: -10, background: 'var(--success)', borderRadius: '50%', padding: '2px' }}>
          <CheckCircle2 size={12} color="#fff" />
        </div>
      )}
      {runStatus?.status === 'error' && (
        <div style={{ position: 'absolute', top: -10, right: -10, background: 'var(--error)', borderRadius: '50%', padding: '2px' }}>
          <XCircle size={12} color="#fff" />
        </div>
      )}
      <style>{`
        @keyframes spin-keyframes{100%{transform:rotate(360deg)}}
        .spin-anim{animation:spin-keyframes 1s linear infinite}
      `}</style>
    </div>
  );
});

