import Form from '@/component/mainComponents/contact/Form'

// Messages sent through the website's contact form (moved out of the Contact
// page settings so opening those settings does not mark messages as read).
const page = () => (
  <div className='pt-12'>
    <Form />
  </div>
)

export default page
