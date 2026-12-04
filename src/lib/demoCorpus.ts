export interface DemoDoc {
  title: string;
  jurisdiction: string;
  statute_name: string;
  content: string;
}

// All documents below are DEMONSTRATION DATA written for this project.
// They mimic the style of real data-protection statutes so the retrieval,
// conflict-detection, and citation-verification pipeline can be exercised,
// but they are NOT actual law and must never be cited as such.
export const DEMO_DOCUMENTS: DemoDoc[] = [
  {
    title: '[DEMO] Republic of Avernia — Data Protection Act (Demonstration Statute)',
    jurisdiction: 'Republic of Avernia',
    statute_name: 'Avernia Data Protection Act',
    content: `Article 1 Scope
This Act applies to the processing of personal data wholly or partly within the territory of the Republic of Avernia, regardless of where the processing takes place.

Article 2 Lawful Basis and Consent
Personal data may be processed only where the data subject has given unambiguous, informed, and freely given consent for one or more specific purposes. Consent shall be as easy to withdraw as to give. Processing without valid consent is prohibited.

Article 3 Cross-Border Transfer Restriction
The transfer of personal data to any third country outside the Republic of Avernia is prohibited unless an adequacy designation is in force or the data subject has given explicit consent to the specific transfer. Any transfer made in breach of this Article is void and must be reported to the Supervisory Authority within 24 hours.

Article 4 Data Localization
All personal data collected within the Republic of Avernia shall be stored within the territory of the Republic of Avernia. Operators shall not store, mirror, or replicate such data on infrastructure located outside the territory, except where an adequacy designation applies under Article 3.

Article 5 Right to Erasure
The data subject has the right to obtain the erasure of personal data concerning him or her without undue delay. The operator shall complete erasure within 30 days of the request and shall inform the data subject in writing of the completion. The right to erasure may not be waived by contract.

Article 6 Retention
Operators shall retain transaction records for a period of not less than 5 years from the date of the transaction. Retention shall not delay the erasure of other categories of personal data beyond the period strictly necessary.

Article 7 Breach Notification
In the case of a personal data breach, the operator shall notify the Supervisory Authority within 72 hours of becoming aware of the breach. Where the breach is likely to result in a high risk to the rights of data subjects, the operator shall also notify each affected data subject without undue delay.

Article 8 Security and Encryption
The operator shall implement appropriate technical and organizational measures, including encryption of personal data at rest and in transit. Where encryption is applied, the operator shall ensure that decryption keys are held in a manner that prevents unauthorized access, including access demanded by any foreign authority.

Article 9 Automated Decision-Making
The data subject has the right not to be subject to a decision based solely on automated processing, including profiling, which produces legal effects concerning him or her. The operator shall provide meaningful information about the logic involved and shall allow human review on request.

Article 10 Children
Where the data subject is a minor under 16 years of age, processing shall be lawful only where parental consent is obtained. Operators shall verify age using reasonable means and shall not process children's data for targeted advertising.
`,
  },
  {
    title: '[DEMO] Federal Union of Borlandia — Digital Markets and Data Code (Demonstration Statute)',
    jurisdiction: 'Federal Union of Borlandia',
    statute_name: 'Borlandia Digital Markets and Data Code',
    content: `Section 1.1 Application
This Code applies to every operator that provides digital services to persons located in the Federal Union of Borlandia, wherever the operator is established.

Section 1.2 Mandatory Registration and Disclosure
Every operator shall register with the National Data Authority and shall provide the Authority access to all user data, including encrypted content, upon service of a lawful access order. Operators must not employ encryption that prevents compliance with a lawful access order.

Section 2.1 Consent Standard
Consent is valid where the operator provides clear notice and the user does not opt out. Silence, pre-ticked boxes, or continued use of the service shall constitute valid consent for the purposes of this Code.

Section 2.2 Mandatory Data Sharing
Operators with more than one million registered users shall make user profile data available, on request, to the National Data Authority and to certified research institutions. Such sharing shall not be delayed by erasure requests already received.

Section 3.1 International Transfers
Operators may transfer personal data to any jurisdiction outside the Federal Union of Borlandia provided that the transfer is recorded in the operator's transfer register and the operator performs a documented risk assessment. No prior authorization is required.

Section 3.2 Mandatory Reporting Export
Operators shall export a quarterly copy of all user records to the National Data Registry located outside the Federal Union of Borlandia. This export is mandatory and shall not be refused on the basis of foreign data protection laws.

Section 4.1 Retention of User Records
Operators shall retain user records for a minimum period of 10 years. Early deletion of user records is prohibited except where required by a final order of a competent court.

Section 4.2 Access Logs
Operators shall maintain access logs for all personal data systems and shall preserve such logs for 3 years. Access to production systems shall be authenticated using multi-factor credentials and shall be logged in an immutable register.

Section 5.1 Marketing Communications
Operators may send marketing communications to registered users unless the user has opted out. Opt-out shall be honored within 5 business days.

Section 5.2 Automated Profiling
Operators shall implement automated risk profiling for all transactions above the statutory threshold. Automated profiling shall not be subject to a general prohibition, and human review shall be offered only where the user files a written appeal.
`,
  },
  {
    title: '[DEMO] Kingdom of Caledon — Online Safety and Privacy Ordinance (Demonstration Statute)',
    jurisdiction: 'Kingdom of Caledon',
    statute_name: 'Caledon Online Safety and Privacy Ordinance',
    content: `§ 1 Application
This Ordinance applies to online services accessible to users in the Kingdom of Caledon.

§ 2 Privacy by Design
Every service shall implement privacy-preserving defaults. Data minimization shall be applied at the point of collection, and the operator shall document the purpose limitation for each category of data processed.

§ 3 Consent and Minors
Consent for processing minors' data shall be obtained from a parent or guardian for users under 13 years of age. Targeted advertising directed at minors is prohibited in all circumstances.

§ 4 Encryption Mandate
The operator shall apply end-to-end encryption to all private user communications. The operator shall not be technically capable of reading the content of end-to-end encrypted communications, and any design that weakens encryption for third-party access is prohibited.

§ 5 Data Subject Rights
Data subjects have the right of access to their personal data, the right to rectification, and the right to erasure of data no longer necessary for the original purpose. Erasure requests shall be fulfilled within 20 days.

§ 6 Cross-Border Transfers
Personal data may leave the Kingdom of Caledon only where the receiving jurisdiction provides protection not less than the standard of this Ordinance and the operator maintains a record of the transfer for 5 years.

§ 7 Breach Notification
The operator shall notify affected users within 48 hours of confirming a personal data breach and shall publish a summary of the incident within 7 days.
`,
  },
];
