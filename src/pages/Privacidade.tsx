import { settings } from '../data/settings'

// RASCUNHO da Fase 1. Os textos finais entram na Fase 5, depois da revisão de um advogado ou contador.
export default function Privacidade() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <p className="rounded-lg bg-brand-yellow-300 px-4 py-3 text-sm font-semibold text-brand-green-900">
        Rascunho — este texto ainda será revisado antes do lançamento do site.
      </p>

      <h1 className="mt-6 font-display text-3xl uppercase text-brand-green-800">Política de privacidade</h1>

      <div className="mt-6 space-y-6 leading-relaxed text-neutral-800 [&_h2]:font-display [&_h2]:text-lg [&_h2]:uppercase [&_h2]:text-brand-green-800 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        <section>
          <h2>Quem somos</h2>
          <p className="mt-2">
            Este site é do Auto {settings.stationName}, razão social {settings.legalName}, CNPJ {settings.cnpj}, em{' '}
            {settings.address.city}/{settings.address.state}. O posto é o responsável pelos dados tratados aqui.
          </p>
        </section>

        <section>
          <h2>Quais dados coletamos</h2>
          <p className="mt-2">Só quando você avalia o atendimento em /avaliar:</p>
          <ul className="mt-2">
            <li>nome e telefone;</li>
            <li>o frentista escolhido, a nota e o comentário;</li>
            <li>se você aceitou receber novidades no WhatsApp, com a data do aceite;</li>
            <li>um código derivado do endereço IP, usado só para evitar envios repetidos.</li>
          </ul>
        </section>

        <section>
          <h2>Para que usamos</h2>
          <ul className="mt-2">
            <li>Melhorar o atendimento: as avaliações são lidas só pela administração do posto e nunca aparecem no site.</li>
            <li>
              Se você marcar a caixa de aceite, salvamos seu número no WhatsApp do posto para que você veja os stories
              com produtos e estoque. A avaliação vale com ou sem esse aceite.
            </li>
          </ul>
        </section>

        <section>
          <h2>Seus direitos</h2>
          <p className="mt-2">
            Você pode pedir acesso, correção ou exclusão dos seus dados e sair da lista do WhatsApp a qualquer momento,
            sem custo. No WhatsApp, basta responder <strong>SAIR</strong>.
          </p>
        </section>

        <section>
          <h2>Cookies</h2>
          <p className="mt-2">Este site não usa cookies de publicidade nem de rastreamento.</p>
        </section>

        <section>
          <h2>Contato sobre seus dados</h2>
          {/* PENDENTE: e-mail ou WhatsApp do canal de privacidade e prazo de guarda dos dados. */}
          <p className="mt-2">O canal para pedidos sobre dados pessoais será informado aqui antes do lançamento.</p>
        </section>
      </div>
    </main>
  )
}
