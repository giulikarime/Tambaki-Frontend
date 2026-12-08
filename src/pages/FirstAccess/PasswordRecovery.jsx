import { useState } from "react";
import { useNavigate } from "react-router-dom";
import LogoRestaurant from "../../components/LogoRestaurant/LogoRestaurant";
import { forgotPassword } from "../../services/auth";
import { m, LazyMotion, domAnimation } from "framer-motion";
import './CSS/pass-reco.css'
import Modal from 'react-modal'
import LoadingMessage from "../../components/LoadingMessage";


function PasswordRecovery() {
    const [form, setForm] = useState({ email: "" });
    const [error, setError] = useState(null);
    const [successMessage, setSuccessMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const [sendEmailModalIsOpen,setSendEmailModalIsOpen] = useState(false);

    function close_modal(){
        setSendEmailModalIsOpen(false);
    }

    const modalSendEmailStyle = {
        overlay:{
            backgroundColor: 'transparent',
            position: 'fixed',
            zIndex: 100,
            inset: 0
        },
        content:{
            position: 'absolute',
            top: '10%',
            left:'50%',
            transform: 'translate(-50%,-50%)',
            bottom: 'auto',
            width: '500px',
            padding: '20px',
            borderRadius: '16px',
            border: 'none',
            boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
            backgroundColor: 'rgb(202, 236, 147)',
            display:'flex',
            flexDirection:'column',
            gap:'20px',
            color: '#0a7a18'
        }
    }

    const handleChange = (e) => {
        setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const result = await forgotPassword(form.email.trim());
            setSuccessMessage(
                result.message ||
                `Se o e-mail ${form.email} estiver cadastrado, enviaremos um link em instantes.`
            );
            setSendEmailModalIsOpen(true);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    function back_redirect(){
        navigate(-1);
    }

    return (
        <main className="recovery-page">

            <div id="formulario-reco">
                <section id="form-format-reco">
                    <div id="top-container-reco">
                        <h1> Recuperação de Senha</h1>

                        <form onSubmit={handleSubmit}>

                            <p className="p-yellow">Digite o e-mail cadastrado para receber as instruções de redefinição de senha.</p>

                            {error && <p className="error-message">{error}</p>}

                            <input
                                type="email"
                                name="email"
                                id="email"
                                placeholder="E-mail"
                                value={form.email}
                                onChange={handleChange}
                                required
                            />

                            <button id="enviar"
                                type="submit"
                                disabled={loading}
                            >
                                {loading ? <LoadingMessage>Enviando...</LoadingMessage> : "Enviar instruções para email"}
                            </button>

                            <button
                                onClick={back_redirect}
                                id="voltar"
                                type="button"
                                disabled={loading}
                            >
                                Voltar ao Login
                            </button>

                        </form>
                    </div>
                    <div id="logo-reco">
                        <LogoRestaurant />
                    </div>
                </section>

                
            
                
                <div id="waves" aria-hidden="true">
                    <LazyMotion features={domAnimation} strict>
                        {}
                        <m.div
                            className="wave-track wave-back"
                            animate={{
                                x: ['0%', '-50%'],
                                y: [0, -12, 0],
                            }}
                            transition={{
                                x: {
                                    repeat: Infinity,
                                    repeatType: 'loop',
                                    duration: 20,
                                    ease: 'linear',
                                },
                                y: {
                                    repeat: Infinity,
                                    repeatType: 'mirror',
                                    duration: 7,
                                    ease: 'easeInOut',
                                },
                            }}
                        >
                            <svg
                                viewBox="0 0 2880 400"
                                fill="none"
                                preserveAspectRatio="none"
                                className="wave-svg"
                            >
                                <path
                                    d="M 0 100
                                   Q 360 20, 720 100
                                   T 1440 100
                                   Q 1800 20, 2160 100
                                   T 2880 100
                                   L 2880 400
                                   L 0 400 Z"
                                    fill="#221E52"
                                    fillOpacity="0.45"
                                />
                            </svg>
                        </m.div>
                        {}
                        <m.div
                            className="wave-track wave-front"
                            animate={{
                                x: ['-50%', '0%'],
                                y: [0, 10, 0],
                            }}
                            transition={{
                                x: {
                                    repeat: Infinity,
                                    repeatType: 'loop',
                                    duration: 13,
                                    ease: 'linear',
                                },
                                y: {
                                    repeat: Infinity,
                                    repeatType: 'mirror',
                                    duration: 5,
                                    ease: 'easeInOut',
                                },
                            }}
                        >
                            <svg
                                viewBox="0 0 2880 400"
                                fill="none"
                                preserveAspectRatio="none"
                                className="wave-svg"
                            >
                                <path
                                    d="M 0 80
                                   Q 360 150, 720 80
                                   T 1440 80
                                   Q 1800 150, 2160 80
                                   T 2880 80
                                   L 2880 400
                                   L 0 400 Z"
                                    fill="#15133C"
                                />
                            </svg>
                        </m.div>
                        {}
                        <div className="wave-bottom-fill" />
                    </LazyMotion>
                </div>
        </div>
        <Modal
            isOpen={sendEmailModalIsOpen}  
            onRequestClose={close_modal}
            contentLabel="Enviei o Email"
            shouldCloseOnOverlayClick={true}
            style={modalSendEmailStyle}
            className='modal-send-email'
        >
            <p>{successMessage}</p>
        </Modal>
        </main>
    );
}

export default PasswordRecovery;