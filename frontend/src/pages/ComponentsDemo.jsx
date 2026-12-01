import { useState, useEffect } from 'react';

import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import StatusBadge from '../components/applications/StatusBadge';
import ApplicationCard from '../components/applications/ApplicationCard';

function ComponentsDemo() {
  const [name, setName] = useState('');

  useEffect(() => {
    document.title = name
      ? `Hello ${name} - Components Demo`
      : 'Components Demo';
  }, [name]);

  const sampleApplication = {
    jobTitle: 'Frontend Developer',
    company: 'ABC Technologies',
    location: 'Chennai',
    appliedDate: '2026-12-01',
    status: 'Interview',
  };

  const handleChange = (event) => {
    setName(event.target.value);
  };

  const handleClick = () => {
    alert(`Hello, ${name || 'Developer'}!`);
  };

  return (
    <div className="components-demo">
      <h1>Reusable Components Showcase</h1>
      <p>Day 22 - React Component Architecture</p>

      <section>
        <h2>1. Button Components</h2>
        <Button variant="primary" onClick={handleClick}>
          Primary Button
        </Button>
        <Button variant="secondary">Secondary Button</Button>
        <Button variant="danger">Danger Button</Button>
        <Button disabled>Disabled Button</Button>
      </section>

      <section>
        <h2>2. Input Component</h2>
        <Input
          label="Your Name"
          name="name"
          value={name}
          onChange={handleChange}
          placeholder="Enter your name"
        />
        <p>Your input: {name}</p>
      </section>

      <section>
        <h2>3. Card Component</h2>
        <Card title="Dashboard Statistics">
          <p>Total Applications: 25</p>
          <p>Interviews: 5</p>
          <p>Selected: 2</p>
        </Card>
      </section>

      <section>
        <h2>4. Badge Component</h2>
        <Badge variant="success">Success</Badge>
        <Badge variant="warning">Pending</Badge>
        <Badge variant="danger">Rejected</Badge>
        <Badge variant="info">Information</Badge>
      </section>

      <section>
        <h2>5. StatusBadge Component</h2>
        <StatusBadge status="Applied" />
        <StatusBadge status="Interview" />
        <StatusBadge status="Selected" />
        <StatusBadge status="Rejected" />
      </section>

      <section>
        <h2>6. ApplicationCard Component</h2>
        <ApplicationCard application={sampleApplication} />
      </section>
    </div>
  );
}

export default ComponentsDemo;
