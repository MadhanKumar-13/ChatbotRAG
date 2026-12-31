import { useEffect, useRef, useState } from "react";

const API_URL = "http://localhost:5000/api";


export default function App() {

  // Controls chatbot visibility

  const [isOpen, setIsOpen] = useState(false);


  // Stores input message

  const [message, setMessage] = useState("");


  // Stores conversation messages

  const [messages, setMessages] = useState([

    {
      role: "assistant",

      content:
        "Hi! I'm CollegeBot. Ask me anything about your college guidelines."

    }

  ]);


  // Controls loading state

  const [isLoading, setIsLoading] = useState(false);


  // Stores errors

  const [error, setError] = useState("");


  const bottomRef = useRef(null);


  // Automatically scroll to latest message

  useEffect(() => {

    bottomRef.current?.scrollIntoView({
      behavior: "smooth"
    });

  }, [messages, isLoading]);


  // ----------------------------------
  // SEND MESSAGE TO BACKEND
  // ----------------------------------

  async function sendMessage(event) {

    event.preventDefault();

    const question = message.trim();

    if (!question || isLoading) return;


    const previousMessages = messages;


    // Display user message immediately

    setMessages(current => [

      ...current,

      {
        role: "user",
        content: question
      }

    ]);


    setMessage("");

    setError("");

    setIsLoading(true);


    try {

      // Send question to Express backend

      const response = await fetch(
        `${API_URL}/chat`,
        {

          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({

            message: question,

            history: previousMessages.slice(-6)

          })

        }
      );


      const data = await response.json();


      if (!response.ok) {

        throw new Error(
          data.error || "Request failed"
        );

      }


      // Display AI response

      setMessages(current => [

        ...current,

        {
          role: "assistant",

          content: data.answer,

          sources: data.sources || []

        }

      ]);

    }

    catch (err) {

      setError(
        err.message || "Something went wrong"
      );

    }

    finally {

      setIsLoading(false);

    }

  }


  // ----------------------------------
  // JSX
  // ----------------------------------

  return (

    <main className="page">


      {/* CHATBOT LAUNCHER */}

      {!isOpen && (

        <button

          className="launcher"

          onClick={() => setIsOpen(true)}

        >

          <span className="launcher-icon">
            ✦
          </span>

          <span>

            <strong>
              Ask CollegeBot
            </strong>

            <small>
              College guidelines assistant
            </small>

          </span>

          <span className="launcher-arrow">
            ↗
          </span>

        </button>

      )}


      {/* CHATBOT WINDOW */}

      {isOpen && (

        <section className="chat-window">


          {/* HEADER */}

          <header className="chat-header">

            <div className="bot-avatar">
              ✦
            </div>

            <div className="header-copy">

              <strong>
                CollegeBot
              </strong>

              <span>
                <i className="status-dot"></i>
                College guidelines assistant
              </span>

            </div>


            {/* CLOSE BUTTON */}

            <button

              className="close-button"

              onClick={() => setIsOpen(false)}

            >
              ×
            </button>

          </header>


          {/* CHAT BODY */}

          <div className="chat-body">


            <div className="welcome-note">

              Answers are based on the college guideline PDF.

            </div>


            {/* DISPLAY MESSAGES */}

            {messages.map((item, index) => (

              <div

                className={`message-row ${item.role}`}

                key={index}

              >

                <div className="message-bubble">

                  {item.content}


                  {/* DISPLAY SOURCES */}

                  {item.sources?.length > 0 && (

                    <div className="sources">

                      Retrieved chunk IDs:

                      {" "}

                      {item.sources
                        .map(source => source.id)
                        .join(", ")}

                    </div>

                  )}

                </div>

              </div>

            ))}


            {/* LOADING MESSAGE */}

            {isLoading && (

              <div className="message-row assistant">

                <div className="message-bubble typing">

                  CollegeBot is thinking...

                </div>

              </div>

            )}


            {/* ERROR MESSAGE */}

            {error && (

              <div className="error-message">

                {error}

              </div>

            )}


            <div ref={bottomRef}></div>

          </div>


          {/* INPUT AREA */}

          <form

            className="chat-input-area"

            onSubmit={sendMessage}

          >

            <textarea

              value={message}

              onChange={event =>
                setMessage(event.target.value)
              }

              onKeyDown={event => {

                if (
                  event.key === "Enter" &&
                  !event.shiftKey
                ) {

                  event.preventDefault();

                  sendMessage(event);

                }

              }}

              placeholder="Ask about attendance, exams, leave..."

              rows="1"

            />


            <button

              type="submit"

              disabled={!message.trim() || isLoading}

            >

              ↑

            </button>

          </form>


          <div className="privacy-note">

            Verify important rules in the official PDF.

          </div>

        </section>

      )}

    </main>

  );

}