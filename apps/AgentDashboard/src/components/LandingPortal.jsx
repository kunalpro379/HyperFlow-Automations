import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Workflow,
  ArrowRight,
  ShieldCheck,
  Zap,
  Globe,
  Lock,
  CheckCircle,
  Play,
  Layers,
  Laptop
} from 'lucide-react';
import { Button } from './ui/button';
import { WorkflowPreview } from './workflow-preview';

export default function LandingPortal({ onEnterWorkspace, onOpenAuth }) {
  const { user, license, loginWithOAuth, devDemoLogin } = useAuth();

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#000000',
      color: '#ffffff',
      fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
      position: 'relative',
      overflowX: 'hidden'
    }}>
      {/* Header Bar - Sharp, Brutalist Black & White */}
      <header style={{
        height: '64px',
        borderBottom: '1px solid #1f242d',
        backgroundColor: '#000000',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 36px',
        position: 'sticky',
        top: 0,
        zIndex: 50
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <img
            src="/HyperflowLogo.png"
            alt="Hyperflow Logo"
            style={{
              width: '32px',
              height: '32px',
              objectFit: 'contain'
            }}
          />
          <span style={{ fontSize: '18px', fontWeight: 800, letterSpacing: '-0.03em', color: '#ffffff' }}>
            HYPERFLOW<span style={{ color: '#888888' }}>.</span>
          </span>
          <span style={{
            fontSize: '10.5px',
            fontWeight: 700,
            padding: '2px 8px',
            borderRadius: '0px',
            background: '#111111',
            color: '#ffffff',
            border: '1px solid #262626',
            letterSpacing: '0.08em',
            textTransform: 'uppercase'
          }}>
            Enterprise
          </span>
        </div>

        {/* Auth / Account Nav Item */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 14px',
                borderRadius: '0px',
                background: '#111111',
                border: '1px solid #262626'
              }}>
                <div style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '0px',
                  background: '#ffffff',
                  color: '#000000',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '11px',
                  fontWeight: 800
                }}>
                  {(user.displayName || user.username || user.email || 'U').charAt(0).toUpperCase()}
                </div>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#ffffff' }}>
                  {user.displayName || user.username || user.email}
                </span>
                <span style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '1px 6px',
                  borderRadius: '0px',
                  background: '#ffffff',
                  color: '#000000'
                }}>
                  {license?.allowed ? `${license.trialDaysLeft ?? 7}D TRIAL` : 'EXPIRED'}
                </span>
              </div>

              <Button
                onClick={onEnterWorkspace}
                style={{
                  background: '#ffffff',
                  color: '#000000',
                  border: '1px solid #ffffff',
                  borderRadius: '0px',
                  fontWeight: 700,
                  fontSize: '13px',
                  padding: '0 20px',
                  height: '38px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em'
                }}
              >
                Enter Workspace <ArrowRight size={14} />
              </Button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Button
                variant="ghost"
                onClick={onOpenAuth}
                style={{
                  color: '#888888',
                  fontSize: '13px',
                  fontWeight: 600,
                  borderRadius: '0px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}
              >
                Sign In
              </Button>
              <Button
                onClick={onOpenAuth}
                style={{
                  background: '#ffffff',
                  color: '#000000',
                  border: '1px solid #ffffff',
                  borderRadius: '0px',
                  fontWeight: 700,
                  fontSize: '13px',
                  padding: '0 20px',
                  height: '38px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em'
                }}
              >
                Start 7-Day Free Trial
              </Button>
            </div>
          )}
        </div>
      </header>

      {/* Hero Section - Monochromatic Luxury */}
      <section style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '72px 24px 80px',
        textAlign: 'center',
        position: 'relative'
      }}>
        {/* Monochromatic Tag */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '6px 14px',
          borderRadius: '0px',
          background: '#0a0a0a',
          border: '1px solid #262626',
          fontSize: '11.5px',
          fontWeight: 700,
          color: '#ffffff',
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          marginBottom: '32px'
        }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '0px', background: '#ffffff' }} />
          Hyperflow Autonomous System · 7-Day Access Control
        </div>

        {/* Main Headline */}
        <h1 style={{
          fontSize: 'clamp(40px, 6vw, 76px)',
          fontWeight: 900,
          letterSpacing: '-0.04em',
          lineHeight: 1.04,
          marginBottom: '24px',
          color: '#ffffff',
          textTransform: 'uppercase'
        }}>
          Autonomous Workflows.
          <br />
          <span style={{ color: '#888888' }}>
            Zero Compromise.
          </span>
        </h1>

        {/* Description */}
        <p style={{
          fontSize: '17px',
          color: '#999999',
          maxWidth: '640px',
          margin: '0 auto 40px',
          lineHeight: 1.6,
          fontWeight: 400
        }}>
          Execute multi-agent workflows, browser automations, and enterprise tools on a unified canvas. Log in to activate your dedicated 7-day free trial.
        </p>

        {/* Call to Actions */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '14px',
          flexWrap: 'wrap',
          marginBottom: '40px'
        }}>
          {user ? (
            <Button
              size="lg"
              onClick={onEnterWorkspace}
              style={{
                background: '#ffffff',
                color: '#000000',
                height: '46px',
                padding: '0 32px',
                borderRadius: '0px',
                fontSize: '14px',
                fontWeight: 800,
                border: '1px solid #ffffff',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}
            >
              Open Hyperflow Workspace <ArrowRight size={16} />
            </Button>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
              <Button
                size="lg"
                onClick={onOpenAuth}
                style={{
                  background: '#ffffff',
                  color: '#000000',
                  height: '46px',
                  padding: '0 28px',
                  borderRadius: '0px',
                  fontSize: '14px',
                  fontWeight: 800,
                  border: '1px solid #ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}
              >
                Sign In With GitHub / Google <ArrowRight size={16} />
              </Button>

              <Button
                size="lg"
                onClick={() => {
                  if (devDemoLogin) devDemoLogin();
                }}
                style={{
                  background: '#10b981',
                  color: '#ffffff',
                  height: '46px',
                  padding: '0 28px',
                  borderRadius: '0px',
                  fontSize: '14px',
                  fontWeight: 800,
                  border: '1px solid #10b981',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}
              >
                <ShieldCheck size={16} /> Offline / Developer Login
              </Button>
            </div>
          )}
        </div>

        {/* Feature Checkmarks */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '28px',
          fontSize: '12px',
          color: '#777777',
          fontWeight: 600,
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
          marginBottom: '56px'
        }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '4px', height: '4px', background: '#fff' }} /> 7-Day Free Trial
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '4px', height: '4px', background: '#fff' }} /> Central Keycloak OAuth2
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '4px', height: '4px', background: '#fff' }} /> Local Execution Isolation
          </span>
        </div>

        {/* Workflow Canvas Preview Box - Sharp Minimalist Border */}
        <div style={{
          borderRadius: '0px',
          border: '1px solid #262626',
          background: '#080808',
          padding: '24px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ display: 'flex', gap: '6px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '0px', background: '#ffffff' }} />
              <div style={{ width: '8px', height: '8px', borderRadius: '0px', background: '#666666' }} />
              <div style={{ width: '8px', height: '8px', borderRadius: '0px', background: '#222222' }} />
            </div>
            <span style={{ fontSize: '11px', color: '#666666', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Visual Graph Canvas · Multi-Node Pipeline
            </span>
            <div style={{ width: '40px' }} />
          </div>
          <WorkflowPreview variant={0} />
        </div>
      </section>

      {/* Feature Grid Section - Brutalist Box Structure */}
      <section style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '20px 24px 80px',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '1px',
        background: '#262626',
        border: '1px solid #262626'
      }}>
        <div style={{
          padding: '32px',
          borderRadius: '0px',
          background: '#050505'
        }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '0px',
            background: '#ffffff',
            color: '#000000',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '18px'
          }}>
            <ShieldCheck size={20} />
          </div>
          <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#ffffff', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            Central Authentication Server
          </h3>
          <p style={{ fontSize: '13px', color: '#777777', lineHeight: 1.6 }}>
            Users sign in through Keycloak (Google / GitHub) and start a 7-day trial. Client application files do not contain license secrets.
          </p>
        </div>

        <div style={{
          padding: '32px',
          borderRadius: '0px',
          background: '#050505'
        }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '0px',
            background: '#ffffff',
            color: '#000000',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '18px'
          }}>
            <Zap size={20} />
          </div>
          <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#ffffff', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            Client-Side Cache Verification
          </h3>
          <p style={{ fontSize: '13px', color: '#777777', lineHeight: 1.6 }}>
            The local Java License Client caches active sessions in-memory so execution requests run locally with zero latency.
          </p>
        </div>

        <div style={{
          padding: '32px',
          borderRadius: '0px',
          background: '#050505'
        }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '0px',
            background: '#ffffff',
            color: '#000000',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '18px'
          }}>
            <Layers size={20} />
          </div>
          <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#ffffff', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            User Workspace & Projects
          </h3>
          <p style={{ fontSize: '13px', color: '#777777', lineHeight: 1.6 }}>
            Once authenticated, unlock your personal workspace with project isolation, templates, and Python action engine.
          </p>
        </div>
      </section>
    </div>
  );
}
