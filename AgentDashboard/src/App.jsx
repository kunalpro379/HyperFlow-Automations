import React, { useState, useCallback, useEffect } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  useNodesState,
  useEdgesState,
  Controls,
  Background,
  BackgroundVariant,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import Topbar from './components/Topbar';
import ActivityBar from './components/ActivityBar';
import LeftPanel from './components/LeftPanel';
import PropertiesPanel from './components/PropertiesPanel';
import CustomNode from './components/nodes/CustomNode';
import FormModal from './components/FormModal';
import CodeEditorModal from './components/CodeEditorModal';
import SearchReplaceWidget from './components/SearchReplaceWidget';
import AgentPanel from './components/AgentPanel';
import Dashboard from './components/Dashboard';
import CodeEditorTab from './components/CodeEditorTab';
import { CHATGPT_TEMPLATE } from './templates/chatgpt_flow';

import './index.css';

const nodeTypes = {
  customNode: CustomNode,
};

const initialNodes = [
  {
    id: '1',
    type: 'customNode',
    position: { x: 250, y: 150 },
    data: {
      label: 'On Webhook Received',
      type: 'trigger',
      icon: 'Webhook',
      color: '#10b981',
      desc: 'Triggers when a webhook is received'
    }
  }
];

import { BrowserRouter, Routes, Route, useNavigate, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

// App screen enum
const SCREEN = {
  HOME: 'home',
  WORKFLOW: 'workflow',
  CODE: 'code'
};

function MainApp() {
  const [screen, setScreen] = useState(SCREEN.HOME);
  const [currentProject, setCurrentProject] = useState(null);
  const [theme, setTheme] = useState('light');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  const { id: routeProjectId } = useParams();

  useEffect(() => {
    if (routeProjectId && !currentProject) {
      setIsLoading(true);
      fetch('http://localhost:3000/api/projects')
        .then(r => r.json())
        .then(d => {
          if (d.projects) {
            const proj = d.projects.find(p => p.id === routeProjectId);
            if (proj) {
              setCurrentProject(proj);
              if (proj.workflowData) {
                setNodes(proj.workflowData.nodes || initialNodes);
                setEdges(proj.workflowData.edges || []);
              } else {
                setNodes(initialNodes);
                setEdges([]);
              }
              setScreen(SCREEN.WORKFLOW);
            } else {
              navigate('/');
            }
          }
          setIsLoading(false);
        })
        .catch(err => {
          console.error(err);
          setIsLoading(false);
          navigate('/');
        });
    } else if (!routeProjectId && screen !== SCREEN.HOME) {
      setScreen(SCREEN.HOME);
    }
  }, [routeProjectId]);

  const [currentWorkflowFile, setCurrentWorkflowFile] = useState('workflow.json');

  useEffect(() => {
    if (currentProject && currentWorkflowFile) {
      const timer = setTimeout(() => {
        fetch('http://localhost:3000/api/projects/workflows/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ projectId: currentProject.id, filename: currentWorkflowFile, nodes, edges })
        }).catch(err => console.error('Failed to auto-save workflow', err));
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [nodes, edges, currentProject, currentWorkflowFile]);

  const [reactFlowInstance, setReactFlowInstance] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [codeEditorNode, setCodeEditorNode] = useState(null);
  const [nodeStatuses, setNodeStatuses] = useState({});
  const [formRequest, setFormRequest] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isDeploying, setIsDeploying] = useState(false);
  const [activeTab, setActiveTab] = useState('files');
  const [isLeftPanelOpen, setIsLeftPanelOpen] = useState(true);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(true);
  const [isAgentOpen, setIsAgentOpen] = useState(false);
  const [leftWidth, setLeftWidth] = useState(250);
  const [rightWidth, setRightWidth] = useState(300);

  const toggleTheme = () => setTheme(t => {
    if (t === 'light') return 'dark';
    if (t === 'dark') return 'lightpro';
    return 'light';
  });

  const handleSetActiveTab = (tab) => {
    if (tab === 'agent') {
      setIsAgentOpen(prev => !prev);
      return;
    }
    if (tab === 'code') {
      setActiveTab(tab);
      setIsLeftPanelOpen(false);
      return;
    }
    if (tab === activeTab) {
      setIsLeftPanelOpen(prev => !prev);
    } else {
      setActiveTab(tab);
      setIsLeftPanelOpen(true);
    }
  };

  // Open project -> simulate loading -> go to workflow route
  const handleOpenProject = (project) => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setCurrentProject(project);
      setScreen(SCREEN.WORKFLOW);
      navigate(`/project/${project.id}`);
    }, 800);
  };

  const startDragLeft = (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = leftWidth;
    const onMouseMove = (ev) => {
      setLeftWidth(Math.max(150, Math.min(600, startWidth + (ev.clientX - startX))));
    };
    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  const startDragRight = (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = rightWidth;
    const onMouseMove = (ev) => {
      setRightWidth(Math.max(200, Math.min(600, startWidth - (ev.clientX - startX))));
    };
    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  const handleDeploy = async () => {
    setIsDeploying(true);
    try {
      await fetch('http://localhost:3000/api/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodes, edges })
      });
      alert('Workflow deployed! Trigger: POST http://localhost:3000/webhook/trigger');
    } catch {
      alert('Deploy failed. Make sure the Node.js server is running on port 3000.');
    } finally {
      setIsDeploying(false);
    }
  };

  const handleRun = async () => {
    setIsRunning(true);
    try {
      await fetch('http://localhost:3000/webhook/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: 'dashboard_run_button', message: 'Manual Run from Dashboard' })
      });
    } catch {
      alert('Run failed. Make sure the server is running on port 3000 and the workflow is deployed.');
    } finally {
      setIsRunning(false);
    }
  };

  const loadTemplate = (template) => {
    setNodes(template.nodes);
    setEdges(template.edges);
    setSelectedNode(null);
    setNodeStatuses({});
  };

  useEffect(() => {
    const eventSource = new EventSource('http://localhost:3000/api/stream');
    eventSource.addEventListener('workflow_start', () => setNodeStatuses({}));
    eventSource.addEventListener('node_start', (e) => {
      const data = JSON.parse(e.data);
      setNodeStatuses(prev => ({ ...prev, [data.nodeId]: { status: 'running', context: data.context } }));
    });
    eventSource.addEventListener('node_success', (e) => {
      const data = JSON.parse(e.data);
      setNodeStatuses(prev => ({ ...prev, [data.nodeId]: { status: 'success', result: data.result, context: data.context } }));
    });
    eventSource.addEventListener('node_error', (e) => {
      const data = JSON.parse(e.data);
      setNodeStatuses(prev => ({ ...prev, [data.nodeId]: { status: 'error', error: data.error, context: data.context } }));
    });
    eventSource.addEventListener('form_request', (e) => {
      const data = JSON.parse(e.data);
      setFormRequest(data);
    });
    return () => eventSource.close();
  }, []);

  const onConnect = useCallback(
    (params) => setEdges((eds) => addEdge({ ...params, animated: true }, eds)),
    [setEdges],
  );

  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event) => {
      event.preventDefault();
      const typeStr = event.dataTransfer.getData('application/reactflow');
      if (!typeStr) return;
      const nodeData = JSON.parse(typeStr);
      const position = reactFlowInstance.screenToFlowPosition({ x: event.clientX, y: event.clientY });
      const newNode = {
        id: `node_${Date.now()}`,
        type: 'customNode',
        position,
        data: { ...nodeData },
      };
      setNodes((nds) => nds.concat(newNode));
    },
    [reactFlowInstance, setNodes],
  );

  const onNodeClick = (_, node) => setSelectedNode(node);
  const onNodeDoubleClick = (_, node) => {
    const type = node.data?.type;
    if (type?.startsWith('script_') || type === 'run_exe') {
      setCodeEditorNode(node);
    }
  };

  const handleCodeEditorSave = (nodeId, { workspace, mainCommand }) => {
    setNodes(nds => nds.map(n =>
      n.id === nodeId ? { ...n, data: { ...n.data, workspace, mainCommand } } : n
    ));
  };

  const onPaneClick = () => setSelectedNode(null);

  const clearFlow = () => {
    if (window.confirm('Are you sure you want to clear the entire workflow?')) {
      setNodes([]);
      setEdges([]);
      setSelectedNode(null);
    }
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = e => {
        try {
          const content = JSON.parse(e.target.result);
          if (content.nodes && content.edges) {
            setNodes(content.nodes);
            setEdges(content.edges);
            setSelectedNode(null);
            setNodeStatuses({});
          } else {
            alert('Invalid workflow JSON format.');
          }
        } catch {
          alert('Error parsing JSON file.');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const renderedNodes = nodes.map(node => ({
    ...node,
    data: { ...node.data, runStatus: nodeStatuses[node.id] }
  }));

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center h-screen w-full ${theme === 'dark' ? 'bg-[#000000] text-white' : 'bg-white text-black'}`}>
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="animate-spin text-primary" size={40} />
          <p className="font-medium text-sm">Opening project...</p>
        </div>
      </div>
    );
  }

  // ── Project Home Screen
  if (screen === SCREEN.HOME) {
    return (
      <div className={`theme-${theme}`}>
        <Dashboard
          theme={theme}
          onOpenProject={handleOpenProject}
          onToggleTheme={toggleTheme}
        />
      </div>
    );
  }



  // ── Main Workflow Screen
  return (
    <div className={`theme-${theme}`} style={{ display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: 'var(--bg-color)', color: 'var(--text-main)' }}>
      <Topbar
        theme={theme}
        onToggleTheme={toggleTheme}
        onDeploy={handleDeploy}
        isDeploying={isDeploying}
        onClear={clearFlow}
        onRun={handleRun}
        isRunning={isRunning}
        onImport={handleImport}
        onOpenCodeEditor={() => setScreen(SCREEN.CODE)}
        currentProject={currentProject}
      />
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <ActivityBar activeTab={activeTab} setActiveTab={handleSetActiveTab} agentActive={isAgentOpen} />
        <ReactFlowProvider>
          {isLeftPanelOpen && (
            <LeftPanel
              width={leftWidth}
              activeTab={activeTab}
              nodes={nodes}
              edges={edges}
              setNodes={setNodes}
              setEdges={setEdges}
              currentProject={currentProject}
              setCurrentWorkflowFile={setCurrentWorkflowFile}
              currentWorkflowFile={currentWorkflowFile}
              onLoadTemplate={loadTemplate}
              templates={[{ label: 'ChatGPT Automation', template: CHATGPT_TEMPLATE }]}
              onAddNode={(nodeData) => {
                const position = { x: 250, y: 150 };
                const newNode = {
                  id: `node_${Date.now()}`,
                  type: 'customNode',
                  position,
                  data: { ...nodeData },
                };
                setNodes((nds) => nds.concat(newNode));
              }}
            />
          )}

          {/* Left Resizer / Toggle */}
          <div
            onMouseDown={startDragLeft}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'var(--panel-bg)', width: '10px', cursor: 'col-resize',
              borderRight: '1px solid var(--border-color)', position: 'relative', zIndex: 10
            }}
          >
            <div
              onClick={(e) => { e.stopPropagation(); setIsLeftPanelOpen(!isLeftPanelOpen); }}
              className="circle-toggle"
              style={{
                position: 'absolute', right: '-12px', width: '22px', height: '22px',
                borderRadius: '50%', background: 'var(--panel-bg)',
                border: '1px solid var(--border-color)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', zIndex: 20,
                boxShadow: '0 2px 5px rgba(0,0,0,0.15)'
              }}
            >
              <span style={{ color: 'var(--text-muted)', fontSize: '9px', userSelect: 'none' }}>{isLeftPanelOpen ? '◀' : '▶'}</span>
            </div>
          </div>

          {/* Canvas or Code Editor */}
          {activeTab === 'code' ? (
            <div style={{ flex: 1, position: 'relative', background: 'var(--canvas-bg)' }}>
              <CodeEditorTab project={currentProject} theme={theme} />
            </div>
          ) : (
            <div style={{ flex: 1, position: 'relative', background: 'var(--canvas-bg)' }} className="reactflow-wrapper">
              <ReactFlow
                nodes={renderedNodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                onInit={setReactFlowInstance}
                onDrop={onDrop}
                onDragOver={onDragOver}
                onNodeClick={onNodeClick}
                onNodeDoubleClick={onNodeDoubleClick}
                onPaneClick={onPaneClick}
                nodeTypes={nodeTypes}
                fitView
                fitViewOptions={{ maxZoom: 1 }}
                colorMode={theme}
              >
                <Background
                  variant={BackgroundVariant.Dots}
                  gap={22}
                  size={1.4}
                  color={theme === 'dark' ? '#252d42' : '#000000'}
                />
                <Controls style={{ boxShadow: 'var(--shadow-sm)', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--panel-bg)', overflow: 'hidden' }} />
                <SearchReplaceWidget nodes={nodes} setNodes={setNodes} onNodeClick={(e, n) => setSelectedNode(n)} />
              </ReactFlow>
            </div>
          )}

          {/* Right Resizer / Toggle */}
          <div
            onMouseDown={startDragRight}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'var(--panel-bg)', width: '10px', cursor: 'col-resize',
              borderLeft: '1px solid var(--border-color)', position: 'relative', zIndex: 10
            }}
          >
            <div
              onClick={(e) => { e.stopPropagation(); setIsRightPanelOpen(!isRightPanelOpen); }}
              className="circle-toggle"
              style={{
                position: 'absolute', left: '-12px', width: '22px', height: '22px',
                borderRadius: '50%', background: 'var(--panel-bg)',
                border: '1px solid var(--border-color)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', zIndex: 20,
                boxShadow: '0 2px 5px rgba(0,0,0,0.15)'
              }}
            >
              <span style={{ color: 'var(--text-muted)', fontSize: '9px', userSelect: 'none' }}>{isRightPanelOpen ? '▶' : '◀'}</span>
            </div>
          </div>

          {isRightPanelOpen && (
            <PropertiesPanel width={rightWidth} setRightWidth={setRightWidth} selectedNodeId={selectedNode?.id} nodes={renderedNodes} setNodes={setNodes} />
          )}
        </ReactFlowProvider>

        {/* Gemini Agent Panel — slides in from far right */}
        {isAgentOpen && (
          <AgentPanel onClose={() => setIsAgentOpen(false)} />
        )}
      </div>
      <FormModal formRequest={formRequest} onClose={() => setFormRequest(null)} />
      <CodeEditorModal
        isOpen={!!codeEditorNode}
        node={codeEditorNode}
        onClose={() => setCodeEditorNode(null)}
        onSave={handleCodeEditorSave}
      />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainApp />} />
        <Route path="/project/:id" element={<MainApp />} />
        <Route path="*" element={<MainApp />} />
      </Routes>
    </BrowserRouter>
  );
}
