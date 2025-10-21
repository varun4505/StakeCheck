import React from 'react';
import { useParams } from 'react-router-dom';

const ContentDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  return (
    <div>
      <h1 className="text-3xl font-bold">Content Review</h1>
      <p className="text-muted-foreground mt-2">
        Review content and cast your vote
      </p>
      <p className="mt-4">Content ID: {id}</p>
      {/* TODO: Implement content detail and voting */}
    </div>
  );
};

export default ContentDetail;
