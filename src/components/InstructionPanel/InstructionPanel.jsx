export default function InstructionPanel({ steps, currentStep, examMode }) {
  if (examMode) {
    return (
      <aside className="instruction-panel instruction-panel--exam">
        <div className="panel-header">
          <h3>Chế độ Kiểm tra (Exam Mode)</h3>
        </div>
        <p className="exam-notice">
          Hướng dẫn từng bước đã được ẩn. Hãy tự thực hiện đúng trình tự thao tác
          trên bàn thí nghiệm.
        </p>
      </aside>
    );
  }

  return (
    <aside className="instruction-panel">
      <div className="panel-header">
        <h3>Hướng dẫn thao tác</h3>
        <span className="step-counter mono">
          Bước {Math.min(currentStep, steps.length)}/{steps.length}
        </span>
      </div>
      <ol className="step-list">
        {steps.map((step) => {
          const isDone = currentStep > step.id;
          const isCurrent = currentStep === step.id;
          return (
            <li
              key={step.id}
              className={`step-item ${isDone ? 'step-item--done' : ''} ${
                isCurrent ? 'step-item--current' : ''
              }`}
            >
              <div className="step-title">
                <span className="step-badge">{isDone ? '✓' : step.id}</span>
                <span>{step.title}</span>
              </div>
              <p className="step-desc">{step.instruction}</p>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}
