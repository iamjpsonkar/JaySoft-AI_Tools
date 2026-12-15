export class RuntimeAdapter {
  async activate(_request) {
    throw new Error("RuntimeAdapter.activate() must be implemented by a provider-specific adapter");
  }

  async resume(_sessionId) {
    throw new Error("RuntimeAdapter.resume() must be implemented by a provider-specific adapter");
  }
}

export class NotConfiguredRuntimeAdapter extends RuntimeAdapter {
  async activate(request) {
    return {
      status: "NOT_CONFIGURED",
      employee_id: request.employeeId,
      spawned: false,
      persistent_session: false,
      reason: "No provider/runtime adapter is configured.",
    };
  }

  async resume(sessionId) {
    return {
      status: "NOT_CONFIGURED",
      session_id: sessionId,
      resumed: false,
      reason: "No provider/runtime adapter is configured.",
    };
  }
}
