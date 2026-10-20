import React, { useState } from "react";
import { Check, ShieldCheck, Zap, ArrowRight, Users, Sparkles } from "lucide-react";
import { Button } from "./ui/button";

export function PricingTab({ onOpenAuth, onStartTrial }) {
  const [billingCycle, setBillingCycle] = useState("monthly"); // monthly | annual

  const plans = [
    {
      id: "free_trial",
      name: "7-Day Free Trial",
      badge: "Get Started Free",
      price: "$0",
      period: "for 7 days",
      description: "Complete hands-on evaluation of Hyperflow autonomous workflows.",
      features: [
        "Full access to Visual Flow Canvas",
        "Autonomous in-place AI Browser Agent",
        "Full MCP server registry (8 servers)",
        "Single-user personal workspace",
        "Community & documentation support"
      ],
      buttonText: "Start Free Trial",
      variant: "outline",
      popular: false,
      isTrial: true
    },
    {
      id: "personal",
      name: "Personal",
      badge: "Most Popular",
      price: "$10",
      period: "/month",
      description: "Designed for solo engineers, researchers, and individual creators.",
      features: [
        "1 Personal User seat included",
        "Unlimited workflow executions",
        "In-place browser self-healing",
        "Full MCP Server Suite (Playwright, Excel, etc.)",
        "Standard execution queues & storage",
        "Direct email & community support"
      ],
      buttonText: "Upgrade to Personal",
      variant: "brand",
      popular: true,
      isTrial: false
    },
    {
      id: "enterprise",
      name: "Enterprise",
      badge: "Team Tier",
      price: "$50",
      period: "/month (15 Users)",
      description: "Scalable powerhouse for engineering teams, agencies, and operations.",
      features: [
        "15 Team Member seats included ($50/mo total)",
        "Team workspace collaboration & shared flows",
        "High-throughput parallel browser runners",
        "Centralized RBAC & Admin Access Control",
        "Enterprise PostgreSQL DB sync & persistence",
        "Priority 24/7 technical support & SLA"
      ],
      buttonText: "Get Enterprise Tier",
      variant: "outline",
      popular: false,
      isTrial: false
    }
  ];

  return (
    <div className="pricing-container" style={{ padding: '36px 32px', maxWidth: '1280px', margin: '0 auto' }}>
      <div className="pricing-header" style={{ textAlign: 'center', marginBottom: '40px' }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '4px 12px',
          background: '#111111',
          border: '1px solid #333333',
          fontSize: '11px',
          fontWeight: 700,
          color: '#ffffff',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          marginBottom: '14px'
        }}>
          <Sparkles size={13} /> Transparent Hyperflow Tiers
        </div>
        <h2 style={{ fontSize: '36px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '-0.02em', color: '#ffffff', margin: '0 0 10px 0' }}>
          Predictable Pricing. Zero Surprises.
        </h2>
        <p style={{ fontSize: '14px', color: '#888888', maxWidth: '640px', margin: '0 auto' }}>
          Evaluate all features with our <strong>7-Day Free Trial</strong>, then pick <strong>Personal ($10/mo)</strong> or empower your team with <strong>Enterprise ($50/mo for 15 users)</strong>.
        </p>
      </div>

      <div className="pricing-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '24px', alignItems: 'stretch' }}>
        {plans.map((plan) => (
          <div
            key={plan.id}
            className={`pricing-card ${plan.popular ? 'popular' : ''}`}
            style={{
              background: '#0a0a0a',
              border: plan.popular ? '2px solid #ffffff' : '1px solid #262626',
              padding: '32px 26px',
              display: 'flex',
              flexDirection: 'column',
              position: 'relative',
              borderRadius: '0px'
            }}
          >
            {plan.badge && (
              <div style={{
                position: 'absolute',
                top: '-12px',
                left: '24px',
                background: plan.popular ? '#ffffff' : '#141414',
                color: plan.popular ? '#000000' : '#ffffff',
                border: '1px solid #ffffff',
                padding: '2px 10px',
                fontSize: '10px',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.06em'
              }}>
                {plan.badge}
              </div>
            )}

            <div style={{ fontSize: '20px', fontWeight: 800, textTransform: 'uppercase', color: '#ffffff', letterSpacing: '-0.01em', marginBottom: '8px' }}>
              {plan.name}
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', margin: '14px 0 10px 0' }}>
              <span style={{ fontSize: '38px', fontWeight: 900, color: '#ffffff' }}>{plan.price}</span>
              <span style={{ fontSize: '13px', color: '#888888', fontWeight: 600 }}>{plan.period}</span>
            </div>

            <p style={{ fontSize: '12.5px', color: '#999999', lineHeight: 1.5, minHeight: '40px', margin: '0 0 24px 0' }}>
              {plan.description}
            </p>

            <Button
              variant={plan.variant}
              className="pricing-btn"
              onClick={() => {
                if (plan.isTrial) {
                  if (onStartTrial) onStartTrial();
                  else if (onOpenAuth) onOpenAuth();
                } else {
                  if (onOpenAuth) onOpenAuth();
                  else alert(`Selected ${plan.name} Tier (${plan.price}). Connect with checkout.`);
                }
              }}
              style={{
                width: '100%',
                height: '42px',
                fontWeight: 800,
                fontSize: '12.5px',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                marginBottom: '28px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                borderRadius: '0px'
              }}
            >
              <span>{plan.buttonText}</span>
              <ArrowRight size={14} />
            </Button>

            <div style={{ borderTop: '1px solid #222222', paddingTop: '20px', flex: 1 }}>
              <div style={{ fontSize: '10px', fontWeight: 800, color: '#666666', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '14px' }}>
                WHAT'S INCLUDED
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {plan.features.map((feature, idx) => (
                  <li key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '12px', color: '#cccccc', lineHeight: 1.4 }}>
                    <Check size={14} style={{ color: '#ffffff', flexShrink: 0, marginTop: '2px' }} />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>

      {/* Comparison Table */}
      <div style={{ marginTop: '54px', border: '1px solid #222222', background: '#070707', padding: '32px' }}>
        <div style={{ marginBottom: '24px' }}>
          <div style={{ fontSize: '10px', fontWeight: 800, color: '#666666', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            // FEATURE COMPARISON
          </div>
          <h3 style={{ fontSize: '22px', fontWeight: 800, color: '#ffffff', textTransform: 'uppercase', margin: '6px 0 0' }}>
            Compare Hyperflow Tiers Side-By-Side
          </h3>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #333333' }}>
                <th style={{ padding: '12px 14px', color: '#888888', fontWeight: 700, textTransform: 'uppercase' }}>Feature</th>
                <th style={{ padding: '12px 14px', color: '#ffffff', fontWeight: 800 }}>7-Day Free Trial</th>
                <th style={{ padding: '12px 14px', color: '#ffffff', fontWeight: 800 }}>Personal ($10/mo)</th>
                <th style={{ padding: '12px 14px', color: '#ffffff', fontWeight: 800 }}>Enterprise ($50/mo)</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid #1a1a1a' }}>
                <td style={{ padding: '12px 14px', color: '#cccccc' }}>Included User Seats</td>
                <td style={{ padding: '12px 14px', color: '#ffffff' }}>1 User</td>
                <td style={{ padding: '12px 14px', color: '#ffffff' }}>1 User</td>
                <td style={{ padding: '12px 14px', color: '#ffffff', fontWeight: 700 }}>15 Users</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #1a1a1a' }}>
                <td style={{ padding: '12px 14px', color: '#cccccc' }}>Evaluation Duration</td>
                <td style={{ padding: '12px 14px', color: '#ffffff' }}>7 Full Days</td>
                <td style={{ padding: '12px 14px', color: '#888888' }}>Monthly recurring</td>
                <td style={{ padding: '12px 14px', color: '#888888' }}>Monthly recurring</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #1a1a1a' }}>
                <td style={{ padding: '12px 14px', color: '#cccccc' }}>In-Place Browser AI Self-Healing</td>
                <td style={{ padding: '12px 14px', color: '#ffffff' }}>Yes</td>
                <td style={{ padding: '12px 14px', color: '#ffffff' }}>Yes</td>
                <td style={{ padding: '12px 14px', color: '#ffffff' }}>Yes (Parallel execution)</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #1a1a1a' }}>
                <td style={{ padding: '12px 14px', color: '#cccccc' }}>MCP Server Registry</td>
                <td style={{ padding: '12px 14px', color: '#ffffff' }}>All 8 Servers</td>
                <td style={{ padding: '12px 14px', color: '#ffffff' }}>All 8 Servers</td>
                <td style={{ padding: '12px 14px', color: '#ffffff' }}>All 8 Servers + Custom</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #1a1a1a' }}>
                <td style={{ padding: '12px 14px', color: '#cccccc' }}>Supabase PostgreSQL Database Sync</td>
                <td style={{ padding: '12px 14px', color: '#ffffff' }}>Yes</td>
                <td style={{ padding: '12px 14px', color: '#ffffff' }}>Yes</td>
                <td style={{ padding: '12px 14px', color: '#ffffff' }}>Yes + Team Workspaces</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #1a1a1a' }}>
                <td style={{ padding: '12px 14px', color: '#cccccc' }}>RBAC & Central Keycloak/Supabase Auth</td>
                <td style={{ padding: '12px 14px', color: '#ffffff' }}>Yes</td>
                <td style={{ padding: '12px 14px', color: '#ffffff' }}>Yes</td>
                <td style={{ padding: '12px 14px', color: '#ffffff' }}>Advanced Multi-seat Admin</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
