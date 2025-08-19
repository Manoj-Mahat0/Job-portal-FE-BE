import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional

class EmailService:
    def __init__(self):
        # For development, you can use Gmail SMTP or other email services
        self.smtp_server = "smtp.gmail.com"
        self.smtp_port = 587
        self.sender_email = "codeinlastbench@gmail.com"
        self.sender_password = "eywl zhwp qojx mbtn"
        
    def send_otp_email(self, to_email: str, otp: str, user_name: str = "User") -> bool:
        """
        Send OTP email to the user
        """
        print(f"📧 EmailService: Starting to send OTP to {to_email}")
        try:
            # Create message
            msg = MIMEMultipart()
            msg['From'] = self.sender_email
            msg['To'] = to_email
            msg['Subject'] = "Your OTP for JobPortal"
            
            # Email body
            body = f"""
            Hello {user_name},
            
            Your OTP for JobPortal is: {otp}
            
            This OTP will expire in 5 minutes.
            
            If you didn't request this OTP, please ignore this email.
            
            Best regards,
            JobPortal Team
            """
            
            msg.attach(MIMEText(body, 'plain'))
            
            # Send email
            print(f"📧 EmailService: Connecting to SMTP server...")
            server = smtplib.SMTP(self.smtp_server, self.smtp_port)
            print(f"📧 EmailService: Starting TLS...")
            server.starttls()
            print(f"📧 EmailService: Logging in...")
            server.login(self.sender_email, self.sender_password)
            print(f"📧 EmailService: Sending email...")
            text = msg.as_string()
            server.sendmail(self.sender_email, to_email, text)
            server.quit()
            print(f"📧 EmailService: Email sent successfully!")
            
            print(f"OTP Email sent successfully to {to_email}: {otp}")
            print(f"🔐 OTP for {user_name} ({to_email}): {otp}")
            return True
            
        except Exception as e:
            print(f"❌ Error sending email: {e}")
            print(f"❌ Error type: {type(e).__name__}")
            return False

    def send_job_application_notification(self, recruiter_email: str, recruiter_name: str, job_title: str, candidate_name: str, company_name: str) -> bool:
        """
        Send email notification to recruiter when a candidate applies for their job
        """
        print(f"📧 EmailService: Starting to send job application notification to {recruiter_email}")
        try:
            # Create message
            msg = MIMEMultipart()
            msg['From'] = self.sender_email
            msg['To'] = recruiter_email
            msg['Subject'] = f"New Job Application: {candidate_name} applied for {job_title}"
            
            # Email body
            body = f"""
            Hello {recruiter_name},
            
            Great news! You have received a new job application.
            
            Candidate: {candidate_name}
            Job Position: {job_title}
            Company: {company_name}
            
            The candidate has submitted their application and is now available for your review.
            You can view their profile and take action through your JobPortal dashboard.
            
            Best regards,
            JobPortal Team
            """
            
            msg.attach(MIMEText(body, 'plain'))
            
            # Send email
            print(f"📧 EmailService: Connecting to SMTP server...")
            server = smtplib.SMTP(self.smtp_server, self.smtp_port)
            print(f"📧 EmailService: Starting TLS...")
            server.starttls()
            print(f"📧 EmailService: Logging in...")
            server.login(self.sender_email, self.sender_password)
            print(f"📧 EmailService: Sending job application notification...")
            text = msg.as_string()
            server.sendmail(self.sender_email, recruiter_email, text)
            server.quit()
            print(f"📧 EmailService: Job application notification sent successfully!")
            
            return True
            
        except Exception as e:
            print(f"❌ Error sending job application notification: {e}")
            print(f"❌ Error type: {type(e).__name__}")
            return False

    def send_shortlist_notification(self, candidate_email: str, candidate_name: str, recruiter_name: str, company_name: str, job_title: str = None) -> bool:
        """
        Send email notification to candidate when they are shortlisted by a recruiter
        """
        print(f"📧 EmailService: Starting to send shortlist notification to {candidate_email}")
        try:
            # Create message
            msg = MIMEMultipart()
            msg['From'] = self.sender_email
            msg['To'] = candidate_email
            msg['Subject'] = f"Congratulations! You've been shortlisted by {company_name}"
            
            # Email body
            if job_title:
                body = f"""
                Hello {candidate_name},
                
                Congratulations! 🎉
                
                You have been shortlisted by {recruiter_name} from {company_name} for the position of {job_title}.
                
                This is a great achievement and indicates that your profile has caught their attention.
                The recruiter may contact you soon for further discussions or interviews.
                
                Keep your profile updated and be prepared for potential communication.
                
                Best regards,
                JobPortal Team
                """
            else:
                body = f"""
                Hello {candidate_name},
                
                Congratulations! 🎉
                
                You have been shortlisted by {recruiter_name} from {company_name}.
                
                This is a great achievement and indicates that your profile has caught their attention.
                The recruiter may contact you soon for further discussions or interviews.
                
                Keep your profile updated and be prepared for potential communication.
                
                Best regards,
                JobPortal Team
                """
            
            msg.attach(MIMEText(body, 'plain'))
            
            # Send email
            print(f"📧 EmailService: Connecting to SMTP server...")
            server = smtplib.SMTP(self.smtp_server, self.smtp_port)
            print(f"📧 EmailService: Starting TLS...")
            server.starttls()
            print(f"📧 EmailService: Logging in...")
            server.login(self.sender_email, self.sender_password)
            print(f"📧 EmailService: Sending shortlist notification...")
            text = msg.as_string()
            server.sendmail(self.sender_email, candidate_email, text)
            server.quit()
            print(f"📧 EmailService: Shortlist notification sent successfully!")
            
            return True
            
        except Exception as e:
            print(f"❌ Error sending shortlist notification: {e}")
            print(f"❌ Error type: {type(e).__name__}")
            return False

    def send_rejection_notification(self, candidate_email: str, candidate_name: str, recruiter_name: str, company_name: str, job_title: str = None, rejection_reason: str = None) -> bool:
        """
        Send email notification to candidate when they are rejected by a recruiter
        """
        print(f"📧 EmailService: Starting to send rejection notification to {candidate_email}")
        try:
            # Create message
            msg = MIMEMultipart()
            msg['From'] = self.sender_email
            msg['To'] = candidate_email
            msg['Subject'] = f"Application Update from {company_name}"
            
            # Email body
            if job_title:
                body = f"""
                Hello {candidate_name},
                
                Thank you for your interest in the {job_title} position at {company_name}.
                
                After careful consideration, {recruiter_name} has decided not to move forward with your application at this time.
                
                {f"Reason: {rejection_reason}" if rejection_reason else "We appreciate the time you took to apply and wish you the best in your job search."}
                
                Please don't be discouraged - this decision is specific to this particular role and company.
                We encourage you to continue applying for other opportunities that match your skills and experience.
                
                Best regards,
                JobPortal Team
                """
            else:
                body = f"""
                Hello {candidate_name},
                
                Thank you for your interest in opportunities at {company_name}.
                
                After careful consideration, {recruiter_name} has decided not to move forward with your application at this time.
                
                {f"Reason: {rejection_reason}" if rejection_reason else "We appreciate the time you took to apply and wish you the best in your job search."}
                
                Please don't be discouraged - this decision is specific to this particular opportunity.
                We encourage you to continue applying for other positions that match your skills and experience.
                
                Best regards,
                JobPortal Team
                """
            
            msg.attach(MIMEText(body, 'plain'))
            
            # Send email
            print(f"📧 EmailService: Connecting to SMTP server...")
            server = smtplib.SMTP(self.smtp_server, self.smtp_port)
            print(f"📧 EmailService: Starting TLS...")
            server.starttls()
            print(f"📧 EmailService: Logging in...")
            server.login(self.sender_email, self.sender_password)
            print(f"📧 EmailService: Sending rejection notification...")
            text = msg.as_string()
            server.sendmail(self.sender_email, candidate_email, text)
            server.quit()
            print(f"📧 EmailService: Rejection notification sent successfully!")
            
            return True
            
        except Exception as e:
            print(f"❌ Error sending rejection notification: {e}")
            print(f"❌ Error type: {type(e).__name__}")
            return False

    def send_job_application_confirmation(self, candidate_email: str, candidate_name: str, job_title: str, company_name: str) -> bool:
        """
        Send email confirmation to candidate when they apply for a job
        """
        print(f"📧 EmailService: Starting to send job application confirmation to {candidate_email}")
        try:
            # Create message
            msg = MIMEMultipart()
            msg['From'] = self.sender_email
            msg['To'] = candidate_email
            msg['Subject'] = f"Application Received: {job_title} at {company_name}"

            # Email body
            body = f"""
            Hello {candidate_name},

            Thank you for applying for the position of {job_title} at {company_name}.

            We have received your application and the recruiter will review your profile soon.
            You will be notified if you are shortlisted for the next steps.

            Best regards,
            JobPortal Team
            """
            msg.attach(MIMEText(body, 'plain'))

            # Send email
            print(f"📧 EmailService: Connecting to SMTP server...")
            server = smtplib.SMTP(self.smtp_server, self.smtp_port)
            print(f"📧 EmailService: Starting TLS...")
            server.starttls()
            print(f"📧 EmailService: Logging in...")
            server.login(self.sender_email, self.sender_password)
            print(f"📧 EmailService: Sending job application confirmation...")
            text = msg.as_string()
            server.sendmail(self.sender_email, candidate_email, text)
            server.quit()
            print(f"📧 EmailService: Job application confirmation sent successfully!")

            return True
        except Exception as e:
            print(f"❌ Error sending job application confirmation: {e}")
            print(f"❌ Error type: {type(e).__name__}")
            return False

# Create a global instance
email_service = EmailService() 