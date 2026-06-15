const express = require("express");
const router = express.Router();
const validationAgent = require("../agents/validationAgent.js");
const rootCauseAgent = require("../agents/rootCauseAgent.js");
const remediationAgent = require("../agents/remediationAgent.js");
const reporterAgent = require("../agents/reporterAgent.js");

//Routes will be modified to protected routes
router.post("/", async (req, res) => {
  try {
    let context = {
      original: req.body,
    };

    context = await validationAgent(context);
    context = await rootCauseAgent(context);
    context = await remediationAgent(context);
    context = await reporterAgent(context);

    // Save final report
    const savedReport = await Report.create({
      scanId: context.original.alertRef,
      originalFinding: context.original,
      validation: context.validation,
      rootCause: context.rootCause,
      remediation: context.remediation,
      severityScore: context.severityScore,
      riskLevel: context.riskLevel,
      agentSummary: context.report.summary,
    });

    res.status(201).json({
      message: "Multi-agent scan pipeline completed ✅",
      report: context.report,
      reportId: savedReport._id,
    });
  } catch (err) {
    console.error("Pipeline Error:", err);
    res.status(500).json({ error: "Pipeline failed" });
  }
});
module.exports = router;
