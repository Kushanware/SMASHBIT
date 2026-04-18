// src/pages/ExamPlan.jsx - Exam Planner Page

import { useState, useEffect } from 'react';
import { Calendar, AlertCircle, Loader, CheckCircle } from 'lucide-react';
import { generateExamPlan, getLatestExamPlan } from '../api.extended';
import '../styles/forms.css';

export default function ExamPlan({ user, profile }) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    semester: '',
    subjects: [],
    examDates: {},
    dailyStudyHours: 2,
  });
  const [subjectInput, setSubjectInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [generatedPlan, setGeneratedPlan] = useState(null);
  const [existingPlan, setExistingPlan] = useState(null);

  useEffect(() => {
    if (user?.id) {
      loadExistingPlan();
    }
  }, [user]);

  const loadExistingPlan = async () => {
    try {
      const plan = await getLatestExamPlan(user.id);
      if (plan) {
        setExistingPlan(plan);
        setFormData({
          semester: plan.semester,
          subjects: plan.subjects || [],
          examDates: plan.exam_dates || {},
          dailyStudyHours: plan.daily_study_hours || 2,
        });
      }
    } catch (error) {
      console.error('Error loading exam plan:', error);
    }
  };

  const handleAddSubject = () => {
    if (subjectInput.trim()) {
      setFormData({
        ...formData,
        subjects: [...formData.subjects, subjectInput.trim()],
      });
      setSubjectInput('');
    }
  };

  const handleRemoveSubject = (index) => {
    setFormData({
      ...formData,
      subjects: formData.subjects.filter((_, i) => i !== index),
    });
  };

  const handleExamDateChange = (subject, date) => {
    setFormData({
      ...formData,
      examDates: { ...formData.examDates, [subject]: date },
    });
  };

  const handleGeneratePlan = async () => {
    if (formData.subjects.length === 0 || !formData.semester) {
      alert('Please fill in semester and add at least one subject');
      return;
    }

    setLoading(true);
    try {
      const plan = await generateExamPlan({
        userId: user.id,
        semester: formData.semester,
        subjects: formData.subjects,
        examDates: formData.examDates,
        dailyStudyHours: formData.dailyStudyHours,
      });
      setGeneratedPlan(plan);
      setStep(3);
    } catch (error) {
      console.error('Error generating plan:', error);
      alert('Failed to generate exam plan. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>📚 Exam Planner</h1>
        <p>Create a personalized exam preparation schedule</p>
      </div>

      <div className="page-content">
        {/* Step Indicator */}
        <div className="steps-indicator">
          <div className={`step ${step >= 1 ? 'active' : ''}`}>1. Basics</div>
          <div className={`step ${step >= 2 ? 'active' : ''}`}>2. Subjects</div>
          <div className={`step ${step >= 3 ? 'active' : ''}`}>3. Plan</div>
        </div>

        {/* Step 1: Basics */}
        {step === 1 && (
          <div className="card">
            <h2 className="card-title">Exam Basics</h2>
            <div className="form-group">
              <label>Semester</label>
              <select
                value={formData.semester}
                onChange={(e) => setFormData({...formData, semester: e.target.value})}
              >
                <option value="">Select Semester</option>
                <option value="1st-sem">1st Semester</option>
                <option value="2nd-sem">2nd Semester</option>
                <option value="3rd-sem">3rd Semester</option>
                <option value="4th-sem">4th Semester</option>
                <option value="5th-sem">5th Semester</option>
                <option value="6th-sem">6th Semester</option>
                <option value="7th-sem">7th Semester</option>
                <option value="8th-sem">8th Semester</option>
              </select>
            </div>

            <div className="form-group">
              <label>Daily Study Hours</label>
              <input
                type="number"
                min="1"
                max="12"
                value={formData.dailyStudyHours}
                onChange={(e) => setFormData({...formData, dailyStudyHours: parseInt(e.target.value)})}
              />
              <p className="form-help">Hours you can dedicate daily for exam prep</p>
            </div>

            <button className="btn btn-primary" onClick={() => setStep(2)}>
              Next: Add Subjects →
            </button>
          </div>
        )}

        {/* Step 2: Subjects */}
        {step === 2 && (
          <div className="card">
            <h2 className="card-title">Add Subjects</h2>
            <div className="form-group">
              <label>Subject Name</label>
              <div className="input-group">
                <input
                  type="text"
                  placeholder="e.g., Data Structures, DBMS, OS"
                  value={subjectInput}
                  onChange={(e) => setSubjectInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddSubject()}
                />
                <button className="btn btn-primary" onClick={handleAddSubject}>
                  Add Subject
                </button>
              </div>
            </div>

            {formData.subjects.length > 0 && (
              <div className="subjects-list">
                <h3>Selected Subjects ({formData.subjects.length})</h3>
                {formData.subjects.map((subject, idx) => (
                  <div key={idx} className="subject-item">
                    <div>
                      <p className="subject-name">{subject}</p>
                      <input
                        type="date"
                        placeholder="Exam date"
                        onChange={(e) => handleExamDateChange(subject, e.target.value)}
                      />
                    </div>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleRemoveSubject(idx)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="button-group">
              <button className="btn btn-secondary" onClick={() => setStep(1)}>
                ← Back
              </button>
              {formData.subjects.length > 0 && (
                <button className="btn btn-primary" onClick={() => setStep(2)}>
                  Generate Plan →
                </button>
              )}
            </div>
          </div>
        )}

        {/* Step 3: Generated Plan */}
        {step === 3 && generatedPlan && (
          <div className="card">
            <h2 className="card-title">
              <CheckCircle size={24} className="text-success" />
              Your Exam Plan is Ready!
            </h2>

            {generatedPlan.plan?.daywise && (
              <div className="plan-section">
                <h3>Day-wise Schedule</h3>
                {generatedPlan.plan.daywise.map((dayPlan, idx) => (
                  <div key={idx} className="plan-day">
                    <div className="day-header">{dayPlan.day}</div>
                    <ul>
                      {dayPlan.tasks?.map((task, taskIdx) => (
                        <li key={taskIdx}>{task}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {generatedPlan.plan?.weeklyMilestones && (
              <div className="plan-section">
                <h3>Weekly Milestones</h3>
                <ul>
                  {generatedPlan.plan.weeklyMilestones.map((milestone, idx) => (
                    <li key={idx}>{milestone}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="button-group">
              <button className="btn btn-secondary" onClick={() => loadExistingPlan()}>
                Regenerate
              </button>
              <button className="btn btn-primary" onClick={() => alert('PDF export coming soon!')}>
                Export as PDF
              </button>
            </div>
          </div>
        )}

        {/* Current Plan Display */}
        {existingPlan && !generatedPlan && step === 1 && (
          <div className="card alert alert-primary">
            <AlertCircle size={20} />
            <div>
              <h3>You have an active exam plan</h3>
              <p>Semester: {existingPlan.semester} | Subjects: {existingPlan.subjects?.length}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
