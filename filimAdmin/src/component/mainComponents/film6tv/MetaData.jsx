'use client';
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { BACKEND_URL } from '@/utils/backend';

// The Watch page's title and description for Google and shared links
// (film6.ai/watch), like the Meta Data form on the other pages.
const MetaData = () => {
  const [metaData, setMetaData] = useState({ page: 'watch', title: '', description: '' });
  const [metaId, setMetaId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    axios
      .get(`${BACKEND_URL}/api/getmetadata`)
      .then(({ data }) => {
        const meta = data?.data?.[0];
        if (!meta) return;
        setMetaId(meta._id);
        setMetaData({ page: 'watch', title: meta.watch?.title || '', description: meta.watch?.description || '' });
      })
      .catch(() => {});
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setMetaData((prev) => ({ ...prev, [name]: value }));
    setStatus('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (metaId) {
        await axios.put(`${BACKEND_URL}/api/updatemetaData/${metaId}`, metaData);
      } else {
        const { data } = await axios.post(`${BACKEND_URL}/api/postmetaData`, metaData);
        if (data?.data?._id) setMetaId(data.data._id);
      }
      setStatus('Saved - Google and shared links use it within a few minutes.');
    } catch {
      setStatus('Could not save - please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='mt-10 mb-20 max-w-2xl bg-white p-6 border border-yellow-400'>
      <h2 className='text-black font-semibold'>WATCH PAGE - GOOGLE &amp; SHARING</h2>
      <p className='mt-1 mb-4 text-sm text-gray-600'>
        The title and description of film6.ai/watch in Google results and when the link is shared. Empty = the built-in text
        (&quot;FILM6 Watch - AI films to stream&quot;).
      </p>
      <form onSubmit={handleSubmit}>
        <label className='block text-sm text-black mb-1'>Title (about 50-60 characters)</label>
        <input
          type='text'
          name='title'
          value={metaData.title}
          onChange={handleChange}
          maxLength={120}
          placeholder='FILM6 Watch - AI films to stream'
          className='w-full border border-black px-3 py-2 text-black outline-0'
        />
        <label className='block text-sm text-black mb-1 mt-4'>Description (about 150-160 characters)</label>
        <textarea
          name='description'
          value={metaData.description}
          onChange={handleChange}
          rows={3}
          maxLength={300}
          placeholder='Watch award-winning AI films on FILM6: festival winners, premieres and new films from AI filmmakers.'
          className='w-full border border-black px-3 py-2 text-black outline-0'
        />
        <p className='text-xs text-gray-500 mt-1'>{metaData.description.length} characters</p>
        <div className='mt-4 flex items-center gap-4'>
          <button type='submit' disabled={loading} className='bg-black px-6 py-2 text-white disabled:opacity-50'>
            {loading ? 'Saving...' : 'Save'}
          </button>
          {status && <span className='text-sm text-black'>{status}</span>}
        </div>
      </form>
    </div>
  );
};

export default MetaData;
