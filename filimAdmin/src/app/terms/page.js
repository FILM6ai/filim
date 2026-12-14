import LegalPages from '@/component/mainComponents/termCompo/LegalPages';
import MetaData from '@/component/mainComponents/termCompo/MetaData';
import React from 'react';

// Pages > Legal pages: Terms / Privacy / Copyright texts. (The old Quill
// "Terms & Conditions" editor wrote to /api/term, which the site no longer
// shows since the 3 Dec 2026 texts.)
const page = () => {
  return (
    <div className='pt-12'>
      <LegalPages />
      <MetaData />
    </div>
  );
};

export default page;
