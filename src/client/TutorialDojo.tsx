// Rule 38 Tutorial Dojo Menu
import { TUTORIAL_LESSONS, type TutorialLesson } from '../tutorial/lessons.ts';

export function TutorialDojo({
  completedIds,
  onSelectLesson,
  onBack,
}: {
  completedIds: string[];
  onSelectLesson: (lesson: TutorialLesson) => void;
  onBack: () => void;
}) {
  return (
    <div className="rf-dojo-screen">
      <header className="rf-sub-topbar">
        <button type="button" className="rf-btn rf-btn-ghost" onClick={onBack}>← Title</button>
        <h1>Riftbound Tutorial Dojo ({completedIds.length}/{TUTORIAL_LESSONS.length})</h1>
        <div />
      </header>

      <div className="rf-dojo-grid">
        {TUTORIAL_LESSONS.map((lesson) => {
          const done = completedIds.includes(lesson.id);
          return (
            <button
              key={lesson.id}
              type="button"
              className={`rf-dojo-card ${done ? 'rf-dojo-done' : ''}`}
              onClick={() => onSelectLesson(lesson)}
              data-testid={`dojo-${lesson.id}`}
            >
              <div className="rf-dojo-card-top">
                <span className="rf-dojo-num">LESSON {lesson.number}</span>
                {done && <span className="rf-dojo-check">✓ COMPLETED</span>}
              </div>
              <h3>{lesson.title}</h3>
              <p>{lesson.subtitle}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
