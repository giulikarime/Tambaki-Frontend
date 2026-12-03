import logo from "../../assets/Tambaki_Prototype.png";
import "./CSS/create-unit.css";

function CreateUnit() {
    return (
        <main className="create-unit-page">
            <div className="create-unit-wave" aria-hidden="true">
                <svg viewBox="0 0 1440 400" preserveAspectRatio="none">
                    <path
                        d="M0 18 C90 2 140 2 220 16 C310 32 370 34 455 16 C540 -2 610 -5 690 12 C790 34 850 42 945 18 C1035 -5 1090 -1 1170 18 C1260 38 1325 -1 1385 12 C1405 15 1425 23 1440 30 L1440 400 L0 400 Z"
                        fill="#15133C"
                    />
                </svg>
            </div>

            <div className="create-unit-layout">
                <form className="create-unit-card">
                    <section className="create-unit-fields" aria-labelledby="restaurant-details-title">
                        <h2 id="restaurant-details-title">DADOS DO RESTAURANTE</h2>
                        <input type="text" name="businessName" placeholder="Razão Social" aria-label="Razão Social" autoComplete="organization" />
                        <input type="text" name="tradeName" placeholder="Nome Comercial" aria-label="Nome Comercial" autoComplete="organization" />
                        <input type="text" name="cnpj" placeholder="CNPJ" aria-label="CNPJ" inputMode="numeric" />
                        <input type="email" name="businessEmail" placeholder="Email" aria-label="Email do restaurante" autoComplete="email" />
                        <input type="tel" name="phone" placeholder="Telefone" aria-label="Telefone" autoComplete="tel" />
                        <input type="text" name="address" placeholder="Endereço" aria-label="Endereço" autoComplete="street-address" />
                    </section>

                    <section className="create-unit-fields" aria-labelledby="personal-details-title">
                        <h2 id="personal-details-title">DADOS PESSOAIS</h2>
                        <input type="text" name="name" placeholder="Nome" aria-label="Nome" autoComplete="name" />
                        <input type="email" name="email" placeholder="Email" aria-label="Email pessoal" autoComplete="email" />
                        <input type="password" name="password" placeholder="Senha" aria-label="Senha" autoComplete="new-password" />
                        <input type="password" name="confirmPassword" placeholder="Confirmar Senha" aria-label="Confirmar Senha" autoComplete="new-password" />
                        <button type="button">Salvar</button>
                    </section>
                </form>

                <aside className="create-unit-brand">
                    <img src={logo} alt="Logo Tambaki" />
                    <h1>Unidade X</h1>
                    <p>Restaurante</p>
                </aside>
            </div>
        </main>
    );
}

export default CreateUnit;