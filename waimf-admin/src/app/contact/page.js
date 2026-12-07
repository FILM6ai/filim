import Contact from '@/component/mainComponents/contact/Contact'
import Link from 'next/link'
import MetaData from '@/component/mainComponents/contact/MetaData'
import React from 'react'

const page = () => {
  return (
    <div className='pt-12'>
      <MetaData/>
        <Contact/>
        <p className='mx-auto my-10 max-w-3xl text-center text-sm text-gray-600'>
          Messages sent through the contact form are in{' '}
          <Link href='/messages' className='underline'>Messages</Link> in the menu.
        </p>
    </div>
  )
}

export default page