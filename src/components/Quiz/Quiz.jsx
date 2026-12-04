import { useState } from 'react';

export default function Quiz({ questions, onCompleteQuiz }) {
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  if (!questions || questions.length === 0) {
    return (
      <section className="quiz-panel">
        <h3>Kiểm tra kiến thức</h3>
        <p className="result-empty">
          Bài này không có câu hỏi trắc nghiệm. Hãy tự kiểm tra bằng phần tính toán ở tab Kết quả.
        </p>
      </section>
    );
  }

  const score = questions.reduce(
    (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
    0
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (onCompleteQuiz) {
      onCompleteQuiz(score, questions.length);
    }
  };

  const handleReset = () => {
    setAnswers({});
    setSubmitted(false);
  };

  return (
    <section className="quiz-panel">
      <div className="result-header">
        <h3>Kiểm tra kiến thức (Mẫu DEMO)</h3>
        {submitted && (
          <span className="exp-status exp-status--ready">
            Điểm: {score}/{questions.length}
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="quiz-form">
        {questions.map((q, idx) => (
          <div key={q.id} className="quiz-question">
            <p className="quiz-q-title">
              Câu {idx + 1}: {q.question}
            </p>
            <div className="quiz-options">
              {q.options.map((opt, optIdx) => {
                const isSelected = answers[q.id] === optIdx;
                const isCorrect = q.correctIndex === optIdx;
                let optionClass = 'quiz-option';
                if (submitted) {
                  if (isCorrect) optionClass += ' quiz-option--correct';
                  else if (isSelected) optionClass += ' quiz-option--wrong';
                }

                return (
                  <label key={optIdx} className={optionClass}>
                    <input
                      type="radio"
                      name={q.id}
                      checked={isSelected}
                      disabled={submitted}
                      onChange={() =>
                        setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                      }
                    />
                    <span>{opt}</span>
                  </label>
                );
              })}
            </div>
            {submitted && (
              <p className="quiz-explanation">
                <strong>Giải thích:</strong> {q.explanation}
              </p>
            )}
          </div>
        ))}

        <div className="quiz-actions">
          {!submitted ? (
            <button type="submit" className="btn btn-primary">
              Nộp bài
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleReset}
            >
              Làm lại
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
