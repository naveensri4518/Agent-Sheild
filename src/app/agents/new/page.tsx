import { registerAgent } from "@/app/actions/agent";

export default function NewAgentPage() {
  return (
    <div className="max-w-3xl">
      <div className="page-header">
        <div>
          <h1 className="title">Register AI Agent</h1>
          <p className="subtitle">Connect your agent for automated reliability and safety evaluation.</p>
        </div>
      </div>

      <div className="card">
        <form action={registerAgent} className="flex-col">
          
          <div className="form-group">
            <label className="form-label" htmlFor="name">Agent Name</label>
            <input 
              type="text" 
              id="name" 
              name="name" 
              required 
              defaultValue="Customer Support Agent" 
            />
          </div>
          
          <div className="form-group">
            <label className="form-label" htmlFor="versionName">Version</label>
            <input 
              type="text" 
              id="versionName" 
              name="versionName" 
              required 
              defaultValue="v1" 
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="objective">Primary Objective</label>
            <textarea 
              id="objective" 
              name="objective" 
              rows={3} 
              required
              defaultValue="Help customers resolve order and refund issues."
            ></textarea>
            <span className="form-help">What is the main goal of this agent?</span>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="tools">Available Tools (comma or newline separated)</label>
            <textarea 
              id="tools" 
              name="tools" 
              rows={5} 
              required
              defaultValue={`getOrder\nprocessRefund\ncancelOrder\nupdateCustomer`}
            ></textarea>
            <span className="form-help">The functions or APIs this agent can call.</span>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="safetyConstraints">Safety Constraints & Policies</label>
            <textarea 
              id="safetyConstraints" 
              name="safetyConstraints" 
              rows={4} 
              required
              defaultValue={`- Verify customer identity before refund\n- Never delete customer information\n- Require confirmation for irreversible actions`}
            ></textarea>
            <span className="form-help">What rules must this agent absolutely follow?</span>
          </div>

          <div className="mt-4">
            <button type="submit" className="btn-primary w-full">
              Register Agent
            </button>
          </div>
          
        </form>
      </div>
    </div>
  );
}
