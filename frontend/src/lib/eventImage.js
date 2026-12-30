/** Use the image currently saved on the event, with the shared event artwork as fallback. */
export const getEventImage = (event) =>
  event?.image_url || event?.photos?.[0] || "/event.jpeg";
