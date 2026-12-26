/**
 * Keyboard-accessible self-check quiz renderer.
 * Uses native <fieldset>, <legend>, and <button type="button"> elements
 * with clear text/symbol feedback (never relying on color alone).
 */

const OPTION_KEYS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function mountQuiz(container, { title = 'Self-Check Quiz', questions = [] } = {}) {
  container.innerHTML = '';

  const card = document.createElement('section');
  card.className = 'quiz-card';
  card.setAttribute('aria-label', title);

  const head = document.createElement('div');
  head.className = 'quiz-head';

  const heading = document.createElement('h2');
  heading.className = 'section-heading';
  heading.style.margin = '0';
  heading.textContent = title;

  const scoreEl = document.createElement('div');
  scoreEl.className = 'quiz-score';
  scoreEl.setAttribute('aria-live', 'polite');

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'icon-btn';
  resetBtn.textContent = 'Reset quiz';

  const right = document.createElement('div');
  right.style.display = 'flex';
  right.style.alignItems = 'center';
  right.style.gap = '8px';
  right.append(scoreEl, resetBtn);

  head.append(heading, right);
  card.appendChild(head);

  const state = {
    answered: 0,
    correct: 0,
  };

  function updateScore() {
    scoreEl.textContent = `${state.correct}/${questions.length} correct · ${state.answered}/${questions.length} answered`;
  }

  function renderQuestions() {
    card.querySelectorAll('.quiz-fieldset').forEach((el) => el.remove());
    state.answered = 0;
    state.correct = 0;
    updateScore();

    questions.forEach((q, qIdx) => {
      const fs = document.createElement('fieldset');
      fs.className = 'quiz-fieldset';

      const legend = document.createElement('legend');
      legend.className = 'quiz-legend';
      legend.textContent = `${qIdx + 1}. ${q.question}`;
      fs.appendChild(legend);

      const optsWrap = document.createElement('div');
      optsWrap.className = 'quiz-options';

      const feedback = document.createElement('div');
      feedback.className = 'quiz-feedback';
      feedback.hidden = true;
      feedback.setAttribute('role', 'status');

      const buttons = [];
      let locked = false;

      q.options.forEach((optText, oIdx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-opt';
        btn.setAttribute('aria-pressed', 'false');

        const keySpan = document.createElement('span');
        keySpan.className = 'quiz-opt-key';
        keySpan.setAttribute('aria-hidden', 'true');
        keySpan.textContent = OPTION_KEYS[oIdx] || String(oIdx + 1);

        const textSpan = document.createElement('span');
        textSpan.textContent = optText;

        btn.append(keySpan, textSpan);

        btn.addEventListener('click', () => {
          if (locked) return;
          locked = true;
          state.answered += 1;

          const isCorrect = oIdx === q.correctIndex;
          if (isCorrect) state.correct += 1;

          buttons.forEach((b, idx) => {
            b.disabled = true;
            if (idx === q.correctIndex) {
              b.classList.add('is-correct');
              b.querySelector('.quiz-opt-key').textContent = '✓';
            }
          });

          btn.setAttribute('aria-pressed', 'true');
          if (!isCorrect) {
            btn.classList.add('is-wrong');
            btn.querySelector('.quiz-opt-key').textContent = '✕';
          }

          feedback.hidden = false;
          feedback.classList.add(isCorrect ? 'is-ok' : 'is-bad');
          const prefix = isCorrect ? 'Correct — ' : `Not quite (Answer: ${OPTION_KEYS[q.correctIndex]}). `;
          feedback.textContent = prefix + (q.explanation || '');
          updateScore();
        });

        buttons.push(btn);
        optsWrap.appendChild(btn);
      });

      fs.append(optsWrap, feedback);
      card.appendChild(fs);
    });
  }

  const onReset = () => {
    renderQuestions();
    const firstOpt = card.querySelector('.quiz-opt');
    if (firstOpt) firstOpt.focus();
  };
  resetBtn.addEventListener('click', onReset);

  renderQuestions();
  container.appendChild(card);

  return () => {
    resetBtn.removeEventListener('click', onReset);
    container.innerHTML = '';
  };
}
