/* Dataset-neutral runtime state and API access. */
(() => {
  const labels = {
    LIMIT_BAL: "Credit limit", PAY_0: "Payment status · September", PAY_2: "Payment status · August", PAY_3: "Payment status · July", PAY_4: "Payment status · June", PAY_5: "Payment status · May", PAY_6: "Payment status · April",
    BILL_AMT1: "Balance · September", BILL_AMT2: "Balance · August", BILL_AMT3: "Balance · July", BILL_AMT4: "Balance · June", BILL_AMT5: "Balance · May", BILL_AMT6: "Balance · April",
    PAY_AMT1: "Payment made · September", PAY_AMT2: "Payment made · August", PAY_AMT3: "Payment made · July", PAY_AMT4: "Payment made · June", PAY_AMT5: "Payment made · May", PAY_AMT6: "Payment made · April"
  };
  const paymentStatuses = [[-2,"No consumption"],[-1,"On-time payment"],[0,"No delay"],[1,"1 month late"],[2,"2 months late"],[3,"3 months late"],[4,"4 months late"],[5,"5 months late"],[6,"6 months late"],[7,"7 months late"],[8,"8 months late"],[9,"9+ months late"]];
  const defaults = {LIMIT_BAL:50000, BILL_AMT1:20000, BILL_AMT2:20000, BILL_AMT3:20000, BILL_AMT4:20000, BILL_AMT5:20000, BILL_AMT6:20000};
  const categorical = new Set(["PAY_0","PAY_2","PAY_3","PAY_4","PAY_5","PAY_6"]);
  const state = { sweeps:{}, timer:null, features:{}, baseFeatures:{}, overrides:{}, examples:[], activeExample:null, homeAcademic:null, activeDataset:"home" };
  const api = async (path, options={}) => { const response = await fetch(path, options); if (!response.ok) throw new Error(await response.text()); return response.json(); };
  window.CopRuntime = Object.freeze({labels, paymentStatuses, defaults, categorical, state, api, modelLabSessionKey:"cop-model-lab-session-v1"});
})();
