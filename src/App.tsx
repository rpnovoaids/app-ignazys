import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SplashView } from './components/SplashView';
import { LoginView } from './components/LoginView';
import { HomeView } from './components/HomeView';
import { AttendanceHomeView } from './components/AttendanceHomeView';
import { CalendarizationView } from './components/CalendarizationView';
import { AssistantSectionsView } from './components/AssistantSectionsView';
import { AssistantStudentsView } from './components/AssistantStudentsView';
import { TeacherClassesView } from './components/TeacherClassesView';
import { TeacherClassStudentsView } from './components/TeacherClassStudentsView';
import { AssistantSection, TeacherClass } from './types';

type Screen =
  | 'splash'
  | 'login'
  | 'home'
  | 'attendance'
  | 'calendar'
  | 'assistant_sections'
  | 'assistant_students'
  | 'teacher_classes'
  | 'teacher_students';

const AppContent: React.FC = () => {
  const { user, token, logout } = useAuth();
  const [currentScreen, setCurrentScreen] = useState<Screen>('splash');

  // Parameters for sub-screens
  const [selectedSection, setSelectedSection] = useState<AssistantSection | null>(null);
  const [selectedSectionDate, setSelectedSectionDate] = useState<string>('');

  const [selectedClass, setSelectedClass] = useState<TeacherClass | null>(null);
  const [selectedClassDate, setSelectedClassDate] = useState<string>('');

  // Handle splash completion
  const handleSplashFinish = (hasAuth: boolean) => {
    if (hasAuth) {
      setCurrentScreen('home');
    } else {
      setCurrentScreen('login');
    }
  };

  const handleLogout = async () => {
    await logout();
    setCurrentScreen('login');
  };

  switch (currentScreen) {
    case 'splash':
      return <SplashView onFinish={handleSplashFinish} />;

    case 'login':
      return <LoginView onSuccess={() => setCurrentScreen('home')} />;

    case 'home':
      return (
        <HomeView
          onNavigate={(view) => setCurrentScreen(view)}
          onLogout={handleLogout}
        />
      );

    case 'attendance':
      return (
        <AttendanceHomeView
          onBack={() => setCurrentScreen('home')}
          onNavigateToAssistant={() => setCurrentScreen('assistant_sections')}
          onNavigateToTeacher={() => setCurrentScreen('teacher_classes')}
        />
      );

    case 'calendar':
      return <CalendarizationView onBack={() => setCurrentScreen('home')} />;

    case 'assistant_sections':
      return (
        <AssistantSectionsView
          onBack={() => setCurrentScreen('attendance')}
          onSelectSection={(section, date) => {
            setSelectedSection(section);
            setSelectedSectionDate(date);
            setCurrentScreen('assistant_students');
          }}
        />
      );

    case 'assistant_students':
      if (!selectedSection) {
        return (
          <AssistantSectionsView
            onBack={() => setCurrentScreen('attendance')}
            onSelectSection={(section, date) => {
              setSelectedSection(section);
              setSelectedSectionDate(date);
              setCurrentScreen('assistant_students');
            }}
          />
        );
      }
      return (
        <AssistantStudentsView
          gradeSectionId={selectedSection.grade_section_id}
          sectionLabel={selectedSection.section}
          date={selectedSectionDate}
          onBack={() => setCurrentScreen('assistant_sections')}
          onSaved={() => setCurrentScreen('assistant_sections')}
        />
      );

    case 'teacher_classes':
      return (
        <TeacherClassesView
          onBack={() => setCurrentScreen('attendance')}
          onSelectClass={(teacherClass, date) => {
            setSelectedClass(teacherClass);
            setSelectedClassDate(date);
            setCurrentScreen('teacher_students');
          }}
        />
      );

    case 'teacher_students':
      if (!selectedClass) {
        return (
          <TeacherClassesView
            onBack={() => setCurrentScreen('attendance')}
            onSelectClass={(teacherClass, date) => {
              setSelectedClass(teacherClass);
              setSelectedClassDate(date);
              setCurrentScreen('teacher_students');
            }}
          />
        );
      }
      return (
        <TeacherClassStudentsView
          sectionScheduleItemId={selectedClass.id}
          classLabel={selectedClass.label || selectedClass.area_name || 'Clase'}
          date={selectedClassDate}
          onBack={() => setCurrentScreen('teacher_classes')}
          onSaved={() => setCurrentScreen('teacher_classes')}
        />
      );

    default:
      return <LoginView onSuccess={() => setCurrentScreen('home')} />;
  }
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;
