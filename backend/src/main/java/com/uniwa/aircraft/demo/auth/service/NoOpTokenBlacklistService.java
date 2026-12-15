package com.uniwa.aircraft.demo.auth.service;
/*
 * 
 * NoOpTokenBlacklistService.java is a placeholder ("No-Operation")
 * implementation so your JwtAuthenticationFilter can compile and run today 
 * while Antonis builds the real logout/blacklist feature (T-104).
 * 
 * It implements TokenBlacklistService and simply returns false ("no token is blacklisted right now").
 * Because it has @ConditionalOnMissingBean, Spring uses it automatically only while no real blacklist 
 * implementation exists.
 * When Antonis finishes T-104, he creates his own DatabaseTokenBlacklistService (annotated with @Primary 
 * or a custom bean name), and Spring automatically switches to his class—Antonis never has to edit your 
 * JwtAuthenticationFilter.java.
 * 
 * (Tell Antonis: when he builds T-104, he just creates @Service("databaseTokenBlacklistService") 
 * public class DatabaseTokenBlacklistService implements TokenBlacklistService and it will plug right 
 * into your filter with zero merge conflicts.)
 */
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.stereotype.Service;

@Service
@ConditionalOnMissingBean(name = "databaseTokenBlacklistService")
public class NoOpTokenBlacklistService implements TokenBlacklistService {
    @Override
    public boolean isBlacklisted(String token) {
        return false;
    }
}

