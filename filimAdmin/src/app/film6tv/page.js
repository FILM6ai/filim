import Films from '@/component/mainComponents/film6tv/Films'
import PageSettings from '@/component/mainComponents/film6tv/PageSettings'
import MetaData from '@/component/mainComponents/film6tv/MetaData'
import React from 'react'

const page = () => {
  return (
    <div className='pt-12'>
      <Films />
      <PageSettings />
      <MetaData />
    </div>
  )
}

export default page
