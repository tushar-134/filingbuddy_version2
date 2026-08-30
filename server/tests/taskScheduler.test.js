const Task = require("../models/Task");
const { maybeGenerateNextRecurringTask } = require("../controllers/taskController");

describe("Recurring Task Logic Unit Validation", () => {
  test("maybeGenerateNextRecurringTask returns null if creationDate is in the future (> now)", async () => {
    const futureCreationDate = new Date(Date.now() + 30 * 86400000); // 30 days in future
    const task = {
      isRecurring: true,
      recurringGeneratedTask: null,
      dueDate: new Date(Date.now() + 60 * 86400000),
      recurringConfig: {
        frequency: "quarterly",
        daysBeforeDue: 28,
        nextDueDate: new Date(Date.now() + 90 * 86400000),
        creationDate: futureCreationDate,
      },
    };

    const result = await maybeGenerateNextRecurringTask(task);
    expect(result).toBeNull();
  });

  test("Task pre-save hook handles string and Date types safely", () => {
    const task = new Task({
      category: "VAT",
      taskType: "VAT Return",
      dueDate: new Date("2026-07-28"),
      isRecurring: true,
      recurringConfig: {
        frequency: "quarterly",
        daysBeforeDue: 28,
        nextDueDate: "2026-10-28", // String type
      },
    });

    // Run schema validation/pre-save hook
    task.schema.methods = {};
    // Trigger pre-save hook manually
    const hooks = task.schema.s.hooks._pres.get("save");
    for (const hook of hooks) {
      hook.fn.call(task);
    }

    expect(task.recurringConfig.creationDate).toBeDefined();
    expect(task.recurringConfig.creationDate instanceof Date).toBe(true);
    expect(isNaN(task.recurringConfig.creationDate.getTime())).toBe(false);
    expect(task.recurringConfig.creationDate.toISOString()).toContain("2026-09-30");
  });
});
