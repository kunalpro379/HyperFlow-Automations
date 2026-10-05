import React from "react";
import { Check } from "lucide-react";
import { Button } from "./ui/button";

export function PricingTab() {
  const plans = [
    {
      name: "Starter",
      price: "$10",
      description: "Perfect for individuals exploring agentic workflows.",
      features: [
        "100 Agent runs/month",
        "Standard integrations",
        "Basic analytics",
        "Community support"
      ],
      buttonText: "Subscribe",
      variant: "outline",
      popular: false,
    },
    {
      name: "Pro",
      price: "$49",
      description: "For professionals and teams building robust automations.",
      features: [
        "1,000 Agent runs/month",
        "Premium models (GPT-4, Claude 3.5)",
        "Advanced analytics & logs",
        "Priority support"
      ],
      buttonText: "Get started",
      variant: "brand",
      popular: true,
    },
    {
      name: "Teams",
      price: "$99",
      description: "Better, together. Shared billing. One bucket of credits for the team.",
      features: [
        "Unlimited Agent runs",
        "Team collaboration & management",
        "Shared billing & central admin",
        "Premium support"
      ],
      buttonText: "Subscribe",
      variant: "outline",
      popular: false,
    },
    {
      name: "Enterprise",
      price: "Custom",
      description: "Tailored to your org. Scale across your entire organization.",
      features: [
        "Custom credits & seats",
        "Unlimited team seats",
        "Dedicated support engineer",
        "SLA guarantees & uptime"
      ],
      buttonText: "Contact sales",
      variant: "outline",
      popular: false,
    }
  ];

  return (
    <div className="pricing-container">
      <div className="pricing-header">
        <h2>A plan for every kind of workflow. Pick yours.</h2>
        <p>Transparent pricing. Cancel anytime.</p>
      </div>

      <div className="pricing-grid">
        {plans.map((plan) => (
          <div key={plan.name} className={`pricing-card ${plan.popular ? 'popular' : ''}`}>
            {plan.popular && <div className="popular-badge">Most Popular</div>}
            <h3>{plan.name}</h3>
            <div className="price">
              <span className="amount">{plan.price}</span>
              {plan.price !== "Custom" && <span className="period">/month + processing fee</span>}
            </div>
            <p className="plan-description">{plan.description}</p>
            
            <Button variant={plan.variant} className="pricing-btn">{plan.buttonText} →</Button>

            <div className="features-list">
              <span className="features-title">WHAT'S INCLUDED</span>
              <ul>
                {plan.features.map((feature, idx) => (
                  <li key={idx}>
                    <Check size={16} className="feature-icon" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>

      <div className="pricing-comparison">
        <div className="comparison-header">
          <span className="features-title">// COMPARE</span>
          <h2>Every plan. Side by side.</h2>
          <p>Every feature. Every limit. Exactly what you get on each plan.</p>
        </div>
        <div className="table-wrapper">
          <table className="comparison-table">
            <thead>
              <tr>
                <th>Features</th>
                <th>Starter<br/><span>$10/mo</span></th>
                <th>Pro<br/><span>$49/mo</span></th>
                <th>Teams<br/><span>$99/mo</span></th>
                <th>Enterprise<br/><span>Custom</span></th>
              </tr>
            </thead>
            <tbody>
              <tr className="section-row"><td colSpan={5}>USAGE</td></tr>
              <tr>
                <td>Agent Runs / Month</td>
                <td>100</td>
                <td>1,000</td>
                <td>Unlimited</td>
                <td>Unlimited</td>
              </tr>
              <tr>
                <td>LLM Token Limits</td>
                <td>Standard limits</td>
                <td>Premium limits</td>
                <td>High throughput</td>
                <td>Custom</td>
              </tr>
              <tr>
                <td>Premium Integrations<br/><span className="text-muted-foreground text-xs">Salesforce, Netsuite, AWS</span></td>
                <td>No</td>
                <td>Yes</td>
                <td>Yes</td>
                <td>Yes</td>
              </tr>
              <tr className="section-row"><td colSpan={5}>COLLABORATION</td></tr>
              <tr>
                <td>Team Seats</td>
                <td>1 Seat</td>
                <td>Up to 5 Seats</td>
                <td>Unlimited</td>
                <td>Unlimited</td>
              </tr>
              <tr>
                <td>Shared Workspaces</td>
                <td>No</td>
                <td>Yes</td>
                <td>Yes</td>
                <td>Advanced Auth</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="pricing-testimonials">
        <div className="features-title">// COMMUNITY</div>
        <h2>Automators love it. Founders, too.</h2>
        
        <div className="testimonials-grid">
          <div className="testimonial-card">
            <p className="quote">
              "Flowspace completely transformed how our team operates. It replaced three different tools and gave us <strong>a single, powerful agentic platform</strong> to orchestrate everything from CRM syncs to complex data pipelines. It feels like having an extra engineer on the team."
            </p>
            <div className="author">
              <div className="author-avatar">SL</div>
              <div>
                <strong>Santiago Luesma</strong>
                <span>via X</span>
              </div>
            </div>
          </div>
          <div className="testimonial-card">
            <p className="quote">
              "Finally ditched Zapier and Make. Their limitations were slowing us down. <strong>Moving all our automated workflows to Flowspace</strong> was the best decision we made this year. The community is fantastic, and the sheer power of the agentic engine is unmatched."
            </p>
            <div className="author">
              <div className="author-avatar">MR</div>
              <div>
                <strong>@mrr0b0t_jk</strong>
                <span>via X</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
