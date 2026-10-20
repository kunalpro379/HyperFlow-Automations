import React, { useState } from 'react';
import { Settings, X, GripVertical, Edit3, Trash2, Copy, Scissors, Clipboard, ChevronLeft, ChevronRight, Search, Replace } from 'lucide-react';

const CustomWorkflowPanel = ({ 
  isOpen, 
  onClose, 
  workflowActions = [], 
  onUpdateActions, 
  onCutNodes, 
  onPasteNodes, 
  canPaste,
  selectedNodes = [],
  onSelectNode 
}) => {
  const [captureMode, setCaptureMode] = useState(false);
  const [editingAction, setEditingAction] = useState(null);
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [showFindReplace, setShowFindReplace] = useState(false);

  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e, dropIndex) => {
    e.preventDefault();
    if (draggedIndex === null) return;

    const newActions = [...workflowActions];
    const draggedAction = newActions[draggedIndex];
    newActions.splice(draggedIndex, 1);
    newActions.splice(dropIndex, 0, draggedAction);
    
    onUpdateActions(newActions);
    setDraggedIndex(null);
  };

  const handleDeleteAction = (index) => {
    const newActions = workflowActions.filter((_, i) => i !== index);
    onUpdateActions(newActions);
  };

  const handleEditAction = (action, index) => {
    setEditingAction({ ...action, index });
  };

  const handleSaveEdit = (updatedAction) => {
    const newActions = [...workflowActions];
    newActions[updatedAction.index] = updatedAction;
    onUpdateActions(newActions);
    setEditingAction(null);
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      right: 0,
      width: '400px',
      height: '100vh',
      background: 'var(--panel-bg)',
      border: '1px solid var(--border-color)',
      borderRadius: '0px',
      zIndex: 1000,
      display: 'flex',
      flexDirection: 'column',
      boxShadow: '0 8px 32px rgba(0,0,0,0.15)'
    }}>
      {/* Header */}
      <div style={{
        padding: '16px',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Settings size={18} style={{ color: 'var(--text-main)' }} />
          <h2 style={{ margin: 0, fontSize: '14px', fontWeight: 700 }}>Custom Workflow</h2>
        </div>
        <button 
          onClick={onClose}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--text-muted)',
            padding: '4px',
            borderRadius: '4px'
          }}
        >
          <X size={16} />
        </button>
      </div>

      {/* Capture Mode Toggle */}
      <div style={{
        padding: '16px',
        borderBottom: '1px solid var(--border-color)'
      }}>
        <div style={{
          padding: '12px',
          background: 'var(--input-bg)',
          borderRadius: '0px',
          border: '1px solid var(--border-color)'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '6px'
          }}>
            <span style={{ fontSize: '12px', fontWeight: 600 }}>Capture Mode</span>
            <label style={{
              position: 'relative',
              display: 'inline-block',
              width: '40px',
              height: '20px'
            }}>
              <input
                type="checkbox"
                checked={captureMode}
                onChange={(e) => setCaptureMode(e.target.checked)}
                style={{ opacity: 0, width: 0, height: 0 }}
              />
              <span style={{
                position: 'absolute',
                cursor: 'pointer',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: captureMode ? 'var(--success)' : 'var(--border-color)',
                transition: '0.2s',
                borderRadius: '20px'
              }}>
                <span style={{
                  position: 'absolute',
                  content: '""',
                  height: '16px',
                  width: '16px',
                  left: captureMode ? '22px' : '2px',
                  bottom: '2px',
                  background: 'white',
                  transition: '0.2s',
                  borderRadius: '50%'
                }} />
              </span>
            </label>
          </div>
          <p style={{
            margin: 0,
            fontSize: '10px',
            color: 'var(--text-muted)',
            lineHeight: '1.3'
          }}>
            {captureMode ? 'Auto-capturing dropped actions' : 'Manual action management'}
          </p>
        </div>
      </div>

      {/* Canvas Tools */}
      <div style={{
        padding: '12px 16px',
        borderBottom: '1px solid var(--border-color)',
        background: 'var(--bg-color)'
      }}>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            onClick={() => setShowFindReplace(!showFindReplace)}
            style={{
              padding: '6px 10px',
              background: showFindReplace ? 'var(--text-main)' : 'var(--input-bg)',
              color: showFindReplace ? 'var(--bg-color)' : 'var(--text-main)',
              border: '1px solid var(--border-color)',
              borderRadius: '4px',
              fontSize: '10px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              fontWeight: 600
            }}
          >
            <Search size={12} />
            Find & Replace
          </button>
          
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '4px' }}>
            <button
              onClick={onCutNodes}
              disabled={selectedNodes.length === 0}
              style={{
                padding: '6px',
                background: selectedNodes.length > 0 ? 'var(--rose-soft)' : 'var(--input-bg)',
                color: selectedNodes.length > 0 ? 'var(--rose)' : 'var(--text-muted)',
                border: '1px solid var(--border-color)',
                borderRadius: '4px',
                cursor: selectedNodes.length > 0 ? 'pointer' : 'not-allowed',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              <Scissors size={12} />
            </button>
            
            <button
              onClick={onPasteNodes}
              disabled={!canPaste}
              style={{
                padding: '6px',
                background: canPaste ? 'var(--success-soft)' : 'var(--input-bg)',
                color: canPaste ? 'var(--success)' : 'var(--text-muted)',
                border: '1px solid var(--border-color)',
                borderRadius: '4px',
                cursor: canPaste ? 'pointer' : 'not-allowed',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              <Clipboard size={12} />
            </button>
          </div>
        </div>

        {showFindReplace && (
          <div style={{
            marginTop: '8px',
            padding: '8px',
            background: 'var(--input-bg)',
            border: '1px solid var(--border-color)',
            borderRadius: '4px'
          }}>
            <div style={{ display: 'flex', gap: '4px', marginBottom: '4px' }}>
              <input
                placeholder="Find nodes..."
                style={{
                  flex: 1,
                  padding: '4px 8px',
                  background: 'var(--bg-color)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '2px',
                  fontSize: '10px'
                }}
              />
              <button style={{
                padding: '4px 8px',
                background: 'var(--text-main)',
                color: 'var(--bg-color)',
                border: 'none',
                borderRadius: '2px',
                fontSize: '9px',
                cursor: 'pointer'
              }}>
                Find
              </button>
            </div>
            <div style={{ display: 'flex', gap: '4px' }}>
              <input
                placeholder="Replace with..."
                style={{
                  flex: 1,
                  padding: '4px 8px',
                  background: 'var(--bg-color)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '2px',
                  fontSize: '10px'
                }}
              />
              <button style={{
                padding: '4px 8px',
                background: 'var(--success)',
                color: 'white',
                border: 'none',
                borderRadius: '2px',
                fontSize: '9px',
                cursor: 'pointer'
              }}>
                Replace
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Actions List */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px'
      }}>
        {workflowActions.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '32px 16px',
            color: 'var(--text-muted)'
          }}>
            <p style={{ margin: 0, fontSize: '12px' }}>No actions yet</p>
            <p style={{ margin: '4px 0 0 0', fontSize: '10px' }}>
              {captureMode ? 'Drop actions here to auto-add' : 'Add actions manually'}
            </p>
          </div>
        ) : (
          workflowActions.map((action, index) => (
            <div
              key={`${action.id || index}-${action.type}`}
              draggable
              onDragStart={(e) => handleDragStart(e, index)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, index)}
              style={{
                padding: '12px',
                background: 'var(--input-bg)',
                border: '1px solid var(--border-color)',
                borderRadius: '0px',
                marginBottom: '8px',
                cursor: 'move',
                position: 'relative',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <GripVertical size={12} style={{ color: 'var(--text-muted)' }} />
                
                <span style={{
                  minWidth: '20px',
                  height: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'var(--success-soft)',
                  color: 'var(--success)',
                  borderRadius: '4px',
                  fontSize: '10px',
                  fontWeight: 700
                }}>
                  {index + 1}
                </span>

                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)' }}>
                    {action.label}
                  </div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                    {action.type}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '4px' }}>
                  <button
                    onClick={() => handleEditAction(action, index)}
                    style={{
                      padding: '4px',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--text-muted)',
                      borderRadius: '2px'
                    }}
                  >
                    <Edit3 size={12} />
                  </button>
                  
                  <button
                    onClick={() => {
                      // Copy action
                      const newActions = [...workflowActions];
                      newActions.splice(index + 1, 0, { ...action, id: `${action.id}_copy` });
                      onUpdateActions(newActions);
                    }}
                    style={{
                      padding: '4px',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--text-muted)',
                      borderRadius: '2px'
                    }}
                  >
                    <Copy size={12} />
                  </button>
                  
                  <button
                    onClick={() => handleDeleteAction(index)}
                    style={{
                      padding: '4px',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--rose)',
                      borderRadius: '2px'
                    }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Edit Panel */}
      {editingAction && (
        <div style={{
          position: 'absolute',
          left: '-350px',
          top: 0,
          width: '340px',
          height: '100%',
          background: 'var(--panel-bg)',
          border: '1px solid var(--border-color)',
          borderRadius: '0px',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 8px 32px rgba(0,0,0,0.2)'
        }}>
          <div style={{
            padding: '16px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <h3 style={{ margin: 0, fontSize: '13px', fontWeight: 700 }}>Edit Action</h3>
            <button
              onClick={() => setEditingAction(null)}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-muted)'
              }}
            >
              <ChevronRight size={16} />
            </button>
          </div>
          
          <div style={{ flex: 1, padding: '16px', overflowY: 'auto' }}>
            <div style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '4px' }}>
                Action Name
              </label>
              <input
                value={editingAction.label}
                onChange={(e) => setEditingAction({ ...editingAction, label: e.target.value })}
                style={{
                  width: '100%',
                  padding: '8px',
                  background: 'var(--input-bg)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '4px',
                  fontSize: '11px'
                }}
              />
            </div>
            
            <div style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '4px' }}>
                Description
              </label>
              <textarea
                value={editingAction.desc || ''}
                onChange={(e) => setEditingAction({ ...editingAction, desc: e.target.value })}
                style={{
                  width: '100%',
                  padding: '8px',
                  background: 'var(--input-bg)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '4px',
                  fontSize: '11px',
                  minHeight: '60px',
                  resize: 'vertical'
                }}
              />
            </div>

            <button
              onClick={() => handleSaveEdit(editingAction)}
              style={{
                width: '100%',
                padding: '8px',
                background: 'var(--success)',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Save Changes
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomWorkflowPanel;